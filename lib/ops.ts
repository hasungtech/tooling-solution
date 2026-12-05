// 매일 자동 운영 (서버 전용) — Vercel Cron(/api/admin/cron, 매일 09:07 한국)과 관리자 «지금 확인» 버튼이 부른다.
//
// ① 메일함: 고객 답장을 문의 건에 붙이고 AI가 한국어 요약·추천 상태를 단다 (상태는 자동으로 바꾸지 않음)
// ② 팔로업: 답이 없는 견적에 3일·7일 팔로업, 유효기간 임박·만료 안내 초안을 만든다 (자동 발송 안 함)
// ③ 하루 넘게 손대지 않은 새 문의를 모아
// ④ 담당자(NOTIFY_TO)에게 «오늘 할 일» 메일 한 통 — 할 일이 없으면 보내지 않는다
import { SITE_URL } from '@/app/site';
import { dueFollow, expiryOf, isStaleNew } from './followup';
import { classifyReply, draftFollowup } from './followupAI';
import { fetchRecent, hasReply, inboxConfigured, matchInquiry, toReply } from './inbox';
import { FOLLOW_KO, listInquiries, updateInquiry, type Inquiry } from './inquiries';
import { sendTicketMail } from './mailer';
import { upstash } from './ratelimit';

const ADMIN = `${SITE_URL}/admin/inquiries/`;

export interface OpsResult {
  at: string; inbox: string; replies: number; drafts: number; stale: number; expiring: number; mailed: boolean; errors: string[];
}

export async function lastOps(): Promise<OpsResult | null> {
  const r = await upstash([['GET', 'ops:last']]);
  try { return r?.[0] ? (JSON.parse(String(r[0])) as OpsResult) : null; } catch { return null; }
}

/** 하루 한 번만 (force면 관리자 수동 실행 — 10분에 한 번) */
async function lock(force: boolean): Promise<boolean> {
  const k = force ? `ops:lock:manual:${Math.floor(Date.now() / 600_000)}` : `ops:lock:${new Date().toISOString().slice(0, 10)}`;
  const r = await upstash([['SET', k, '1', 'NX', 'EX', force ? 600 : 90_000]]);
  return r?.[0] === 'OK';
}

export async function runOps(opts: { force?: boolean; mail?: boolean } = {}): Promise<OpsResult | { skipped: true }> {
  if (!(await lock(!!opts.force))) return { skipped: true };
  const res: OpsResult = { at: new Date().toISOString(), inbox: '-', replies: 0, drafts: 0, stale: 0, expiring: 0, mailed: false, errors: [] };
  let inqs = await listInquiries(200);
  const live = inqs.filter(q => !q.test);
  const fresh: { q: Inquiry; text: string }[] = [];

  // ① 메일함
  if (!inboxConfigured()) res.inbox = '미설정 (SMTP_USER/SMTP_PASS)';
  else {
    try {
      const mails = await fetchRecent(3);
      res.inbox = `확인 ${mails.length}통`;
      for (const m of mails) {
        const no = matchInquiry(m, live);
        const q = no && live.find(x => x.no === no);
        if (!q || hasReply(q, m.id)) continue;
        const r = toReply(m);
        try { Object.assign(r, await classifyReply(q, r)); } catch (e) { res.errors.push(`답장 요약 ${q.no}: ${(e as Error).message.slice(0, 80)}`); }
        const replies = [...(q.replies ?? []), r].sort((a, b) => a.at.localeCompare(b.at)).slice(-30);
        await updateInquiry(q.no, { replies });
        q.replies = replies;
        res.replies++;
        fresh.push({ q, text: `${q.no} · ${q.form.company || q.form.name} — ${r.summaryKo || r.subject}${r.suggest ? ` (추천 상태: ${r.suggest})` : ''}` });
      }
    } catch (e) {
      res.inbox = `오류: ${(e as Error).message.slice(0, 120)}`;
      res.errors.push(res.inbox);
    }
  }
  inqs = live;

  // ② 팔로업·만료 초안
  const drafts: string[] = [];
  for (const q of inqs) {
    const kind = dueFollow(q);
    if (!kind || q.followup?.kind === kind) continue;
    try {
      const d = await draftFollowup(q, kind);
      await updateInquiry(q.no, { followup: { kind, ...d, at: new Date().toISOString() } });
      res.drafts++;
      drafts.push(`${q.no} · ${q.form.company || q.form.name} — ${FOLLOW_KO[kind]}`);
    } catch (e) { res.errors.push(`팔로업 ${q.no}: ${(e as Error).message.slice(0, 80)}`); }
  }
  const expiring = inqs.filter(q => q.status === 'replied' && expiryOf(q)?.state === 'expiring');
  res.expiring = expiring.length;

  // ③ 손대지 않은 새 문의
  const stale = inqs.filter(q => isStaleNew(q));
  res.stale = stale.length;

  // ④ 오늘 할 일 메일
  const parts: string[] = [];
  if (fresh.length) parts.push(`■ 고객 답장 ${fresh.length}건\n${fresh.map(f => `  - ${f.text}\n    ${ADMIN}${f.q.no}#replies`).join('\n')}`);
  if (drafts.length) parts.push(`■ 팔로업 초안 준비 ${drafts.length}건 (확인 후 보내기)\n${drafts.map(d => `  - ${d}\n    ${ADMIN}${d.split(' ')[0]}#followup`).join('\n')}`);
  if (stale.length) parts.push(`■ 24시간 넘게 처리 안 된 새 문의 ${stale.length}건\n${stale.map(q => `  - ${q.no} · ${q.form.company || q.form.name} (${q.country || '-'})\n    ${ADMIN}${q.no}`).join('\n')}`);
  if (res.errors.length) parts.push(`■ 자동 처리 오류\n${res.errors.map(e => `  - ${e}`).join('\n')}`);
  if (parts.length && opts.mail !== false) {
    const tag = [fresh.length && `답장 ${fresh.length}`, drafts.length && `팔로업 ${drafts.length}`, stale.length && `미처리 ${stale.length}`].filter(Boolean).join(' · ');
    res.mailed = !!(await sendTicketMail({
      subject: `[Tooling Solution] 오늘 할 일${tag ? ` — ${tag}` : ''}`,
      text: `오늘 자동 점검 결과입니다.\n\n${parts.join('\n\n')}\n\n메일은 자동으로 나가지 않습니다 — 관리자 화면에서 확인 후 보내세요.\n${ADMIN.replace(/\/$/, '')}\n`,
    }));
  }
  await upstash([['SET', 'ops:last', JSON.stringify(res), 'EX', 30 * 86400]]);
  return res;
}
