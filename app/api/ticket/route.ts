// 견적 요청 · 담당자 연결 접수 API.
//
// 전달: TICKET_WEBHOOK_URL(구글 Apps Script) → 시트에 영구 기록 + 담당자 메일 (lib/notify.ts, docs/운영_설정_안내.md ①).
//   2026-10-28 결정: 카카오워크 알림 폐지 (수출 전용).
// 거짓 접수 금지: 담당자 채널에 실제로 도착하지 않으면 접수번호를 주지 않고 오류를 돌려준다 —
//   고객은 "다시 시도" 안내를 받는다. (로컬 개발 환경만 파일 저장으로 대신하고 delivered:false 표시)
// 스팸 방어: IP 분당·일일 한도 · 작업증명 · 숨은 함정 칸(봇만 채움) · 너무 빠른 제출 · 동의 2종 필수.

import { SITE_URL } from '@/app/site';
import { countryKo, countryOf } from '@/lib/geo';
import { recordTicket } from '@/lib/usage';
import { saveInquiry, updateInquiry } from '@/lib/inquiries';
import { reviewInquiry, reviewText } from '@/lib/reviewAI';
import { maskPII } from '@/lib/policy';
import { after } from 'next/server';
import { appendFile, mkdir } from 'node:fs/promises';
import { randomInt } from 'node:crypto';
import path from 'node:path';
import { DEFAULT_LANG, isLang, LANG_NAMES_KO, type Lang } from '@/lib/i18n';
import { deliverTicket, ticketChannel, type TicketAttachment } from '@/lib/notify';
import { mailConfigured, sendTicketMail, type MailFile } from '@/lib/mailer';
import { isOurBlobUrl, MAIL_ATTACH_MAX_BYTES, TICKET_MAX_FILES, UPLOAD_TYPES, extOf } from '@/lib/uploads';
import { limitIp } from '@/lib/ratelimit';
import { verifyPow } from '@/lib/security';
import { readTicketLines, ticketChecks, ticketLinesText, ticketTag } from '@/lib/inquiryServer';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 180; // 큰 첨부를 메일에 붙이는 시간 + 접수 뒤 AI 전수 검토(after)

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[+\d][\d\s().-]{6,}$/;
const URL_RE = /https?:\/\/|www\.|\.(?:com|net|ru|cn|xyz|top)\b\//i;
/** 사람이 이름·이메일·동의 2개를 채우는 데 걸리는 최소 시간 (자동 완성 포함) */
const MIN_FILL_MS = 2000;
/** 동의 문구 판(version) — 문구를 바꾸면 날짜를 올린다 */
const CONSENT_VERSION = '2026-10-28';

/**
 * 여러 줄 살균 — 개행(\n)은 보존하고 나머지 제어문자만 제거.
 * 항목별로 정리된 초안의 줄바꿈을 유지한다.
 */
function cleanML(v: unknown, max = 800): string {
  const s = String(v ?? '')
    .replace(/\r\n?/g, '\n')
    // eslint-disable-next-line no-control-regex
    .replace(/[\x00-\x09\x0b-\x1f\x7f]+/g, ' ')
    .replace(/[^\S\n]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, max);
  return s || '-';
}

/**
 * 한 줄 살균 — 제어문자(개행 포함) 제거 + 길이 제한.
 * 사용자 입력에 개행·가짜 헤더·멘션을 심어 접수 알림을 위조하는 것을 막는다.
 */
function clean(v: unknown, max = 200): string {
  const s = String(v ?? '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\x00-\x1f\x7f]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, max);
  return s || '-';
}

interface TicketRequest {
  lang: Lang;
  form: {
    company?: string;
    name?: string;
    email?: string;
    phone?: string;
    pref?: string;
  };
  context?: {
    query?: string;
    why?: string;
    draft?: string;
    thread?: unknown;
  };
  /** 문의서(견적 목록) — 견적 포함 여부·상태별로 메일에 나눠 싣는다 (lib/inquiry) */
  lines?: unknown;
  /** 대화 중 고객이 보낸 첨부 원본 (base64) — 담당자 알림 메일에 파일로 붙인다 */
  attachments?: unknown;
  /** 크기 한도로 못 보낸 첨부 이름 */
  attachments_skipped?: unknown;
  /** 저장소(Vercel Blob)에 직접 올린 첨부 — {name, url, size} */
  files_uploaded?: unknown;
  consent?: { use?: boolean; transfer?: boolean };
  /** 숨은 함정 칸 — 사람에게는 보이지 않는다. 값이 있으면 봇 */
  hp?: string;
  /** 폼이 열린 뒤 제출까지 걸린 시간(ms) */
  elapsed?: number;
}

interface TicketEntry {
  no: string;
  ts: string;
  lang: Lang;
  lang_name: string;
  form: { company: string; name: string; email: string; phone: string; pref: string };
  context: { query: string; why: string; draft: string; thread: string };
  consent: { use: true; transfer: true; version: string; ts: string };
}

/** 접수번호 — 한국 날짜 + 무작위 4자리 (서버리스에서도 겹치지 않는다. 예: TS-20261028-7K3P) */
function ticketNo(now: Date): string {
  const kst = new Date(now.getTime() + 9 * 3600_000);
  const pad = (n: number) => String(n).padStart(2, '0');
  const day = `${kst.getUTCFullYear()}${pad(kst.getUTCMonth() + 1)}${pad(kst.getUTCDate())}`;
  const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let tail = '';
  for (let i = 0; i < 4; i++) tail += ALPHA[randomInt(ALPHA.length)];
  return `TS-${day}-${tail}`;
}

/** 고객 언어를 담당자가 읽을 이름으로 — "독일어 (de)". 담당자는 이 언어로 회신한다 (태국어·아랍어·힌디어는 영어) */
function langLabel(v: unknown): string {
  return isLang(v) ? `${LANG_NAMES_KO[v]} (${v})` : String(v ?? '-');
}

/** 접수 알림 본문(살균 완료, 한국어) — 메일·웹훅 공용 */
interface AttLine { name: string; size: number; url?: string; attached: boolean }
interface AttInfo { lines: AttLine[]; skipped: string[] }
const fmtSize = (n: number) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

function buildMessage(entry: TicketEntry, att: AttInfo = { lines: [], skipped: [] }, checks: string[] = []): string {
  const f = entry.form;
  const c = entry.context;
  const company = clean(f.company, 80);
  const query = cleanML(c.query, 600);
  const draft = cleanML(c.draft, 8000);
  const replyLang = ['th', 'ar', 'hi'].includes(entry.lang) ? '영어' : langLabel(entry.lang);
  const kst = new Date(new Date(entry.ts).getTime() + 9 * 3600_000).toISOString().slice(0, 16).replace('T', ' ');
  const line = '────────────────────────────';
  // 메일이 운영의 중심이다 (2026-11-27 결정) — 위에서부터 «누가 · 무엇을 · 어떻게 회신»만 읽으면 되게 정리
  return (
    `■ 이 메일에 «답장»하면 고객에게 바로 갑니다.  회신 언어: ${replyLang}\n` +
    `${line}\n` +
    (checks.length ? `⚠ 견적 전에 확인할 것 (${checks.length})\n` + checks.map(c => `   ☐ ${clean(c, 200)}`).join('\n') + `\n${line}\n` : '') +
    `1. 고객\n` +
    (company !== '-' ? `   회사      ${company}\n` : '') +
    `   담당자    ${clean(f.name, 60)}\n` +
    `   이메일    ${clean(f.email, 120)}\n` +
    `   전화      ${clean(f.phone, 40)}\n` +
    `   회신 선호 ${clean(f.pref, 30)}\n` +
    `   언어·나라 ${clean(entry.lang_name, 60)}\n` +
    `   접수      ${entry.no} · ${kst} (한국 시각)\n` +
    `${line}\n` +
    `2. 요청 내용 (AI 정리 · 한국어)\n` +
    (draft !== '-' ? draft.split('\n').map(l => `   ${l}`).join('\n') : `   ${clean(c.why, 300)}`) + '\n' +
    `${line}\n` +
    `3. 고객이 쓴 원문\n` +
    (query !== '-' ? query.split('\n').map(l => `   ${l}`).join('\n') : '   (없음)') + '\n' +
    `${line}\n` +
    (att.lines.length || att.skipped.length
      ? `첨부 파일 (${att.lines.length}개)\n` +
        att.lines.map(a => `   📎 ${a.name} (${fmtSize(a.size)}) — ${a.attached ? '이 메일에 첨부됨' : '용량이 커서 링크로 전달'}${a.url ? `\n      내려받기: ${a.url}` : ''}\n`).join('') +
        (att.lines.some(a => a.url) ? `   ※ 내려받기 링크는 180일 뒤 자동 삭제됩니다. 필요한 파일은 저장해 두세요.\n` : '') +
        att.skipped.map(n => `   ⚠ ${n} — 크기·형식 때문에 전달 못 함 → 고객에게 이 메일 답장으로 다시 보내 달라고 요청\n`).join('') +
        `${line}\n`
      : '') +
    `4. 다음 할 일\n` +
    `   ☐ 규격·재질·수량 확인 (모호하면 답장으로 질문)\n` +
    `   ☐ 관리자 페이지(문의 관리)에서 단가 입력 → AI 회신·PI 작성 → 한국어 확인 후 발송\n` +
    `   ☐ 답장 후 이 메일에 «회신 완료» 라벨 (Gmail)\n` +
    `${line}\n` +
    `※ 고객 화면에서 전달된 값입니다 (검증 안 됨). 계좌 변경·선입금 요청 같은 결제 지시는 따르지 마세요.\n` +
    (c.thread ? `\n[참고: AI와 나눈 대화 원문]\n${c.thread}` : '')
  );
}

const bad = (error: string, status = 400) => Response.json({ error }, { status });

/** 저장소에 직접 올린 첨부 — 우리 Blob 주소·허용 형식만 */
function readUploaded(v: unknown): { name: string; url: string; size: number }[] {
  const out: { name: string; url: string; size: number }[] = [];
  for (const a of Array.isArray(v) ? v.slice(0, TICKET_MAX_FILES) : []) {
    if (!a || typeof a !== 'object') continue;
    const name = clean((a as { name?: unknown }).name, 120).replace(/[\\/]/g, '_');
    const url = String((a as { url?: unknown }).url ?? '');
    const size = Number((a as { size?: unknown }).size) || 0;
    if (!UPLOAD_TYPES[extOf(name)] || !isOurBlobUrl(url)) continue;
    out.push({ name, url, size });
  }
  return out;
}

/** 첨부 검증 — 허용 형식·개수·크기만 통과 (사이트 업로드 창과 같은 형식). 이름은 경로·제어문자 제거 */
const ATTACH_MIME: Record<string, string> = {
  pdf: 'application/pdf', dxf: 'application/dxf', dwg: 'application/acad', jpg: 'image/jpeg', jpeg: 'image/jpeg',
  png: 'image/png', webp: 'image/webp', csv: 'text/csv',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};
const B64_RE = /^[A-Za-z0-9+/]+={0,2}$/;
function readAttachments(v: unknown, skippedRaw: unknown): { ok: TicketAttachment[]; skipped: string[] } {
  const ok: TicketAttachment[] = [];
  const skipped: string[] = Array.isArray(skippedRaw) ? skippedRaw.slice(0, 10).map(x => clean(x, 120)) : [];
  let total = 0;
  for (const a of Array.isArray(v) ? v.slice(0, 5) : []) {
    if (!a || typeof a !== 'object') continue;
    const name = clean((a as { name?: unknown }).name, 120).replace(/[\\/]/g, '_');
    const b64 = String((a as { b64?: unknown }).b64 ?? '');
    const ext = name.toLowerCase().split('.').pop() ?? '';
    const mime = ATTACH_MIME[ext];
    if (!mime || !b64 || !B64_RE.test(b64) || total + b64.length > 4_200_000) { skipped.push(name); continue; }
    total += b64.length;
    ok.push({ name, mime, b64 });
  }
  return { ok, skipped };
}

/** 접수 직전 대화 → "고객: … / AI: …" 여러 줄 글 (최근 30턴 · 턴당 800자 · 전체 6,000자) */
function threadText(v: unknown): string {
  if (!Array.isArray(v)) return '';
  const lines: string[] = [];
  for (const m of v.slice(-30)) {
    if (!m || typeof m !== 'object') continue;
    const { role, text } = m as { role?: unknown; text?: unknown };
    if ((role !== 'user' && role !== 'assistant') || typeof text !== 'string') continue;
    const s = clean(text, 800);
    if (s !== '-') lines.push(`${role === 'user' ? '고객' : 'AI'}: ${s}`);
  }
  return lines.join('\n').slice(0, 6000);
}

export async function POST(req: Request) {
  // 한도 — 익명 접수 폭주(스팸·메일 도배) 1차 방어
  const rl = await limitIp(req, 'ticket', 8, 30);
  if (!rl.ok) {
    return Response.json({ error: 'rate limited' }, { status: 429, headers: { 'retry-after': String(rl.retryAfter) } });
  }

  let body: TicketRequest;
  try {
    body = (await req.json()) as TicketRequest;
  } catch {
    return bad('invalid body');
  }

  const now = new Date();
  // 함정 칸이 채워졌으면 봇 — 성공처럼 응답하고 버린다 (봇이 우회 방법을 학습하지 않게)
  if (typeof body.hp === 'string' && body.hp.trim()) {
    console.warn('[api/ticket] honeypot hit');
    return Response.json({ no: ticketNo(now), delivered: true });
  }
  if (typeof body.elapsed !== 'number' || body.elapsed < MIN_FILL_MS) return bad('too_fast');
  if (!(await verifyPow(req.headers.get('x-pow')))) return bad('challenge', 403);

  const form = body.form ?? {};
  const name = form.name?.trim();
  const email = form.email?.trim();
  const phone = form.phone?.trim() ?? '';
  if (!name || !email) return bad('name and email are required');
  // 형식 검증 — 오타 이메일·전화가 그대로 리드로 저장돼 회신 실패하는 것을 막는다
  if (!EMAIL_RE.test(email) || email.length > 200) return bad('invalid email');
  if (phone && (!PHONE_RE.test(phone) || phone.length > 40)) return bad('invalid phone');
  if (name.length > 100 || (form.company ?? '').length > 200) return bad('too long');
  // 이름·회사 칸의 링크는 스팸 — 조용히 버린다
  if (URL_RE.test(name) || URL_RE.test(form.company ?? '')) {
    console.warn('[api/ticket] link in name/company');
    return Response.json({ no: ticketNo(now), delivered: true });
  }
  // 개인정보 수집·이용 + 국외 이전 — 둘 다 필수 동의 (서버에서도 확인하고 기록한다)
  if (body.consent?.use !== true || body.consent?.transfer !== true) return bad('consent required');

  const lang: Lang = isLang(body.lang) ? body.lang : DEFAULT_LANG;
  const entry: TicketEntry = {
    no: ticketNo(now),
    ts: now.toISOString(),
    lang,
    // 시트·알림 메일 제목에 나라도 함께 (예: 영어 · 미국(US)) — IP 주소는 저장하지 않는다
    lang_name: [LANG_NAMES_KO[lang], countryKo(countryOf(req))].filter(Boolean).join(' · '),
    form: {
      company: (form.company ?? '').slice(0, 200),
      name: name.slice(0, 100),
      email: email.slice(0, 200),
      phone: phone.slice(0, 50),
      pref: (form.pref ?? '').slice(0, 50),
    },
    context: {
      query: (body.context?.query ?? '').slice(0, 2000),
      why: (body.context?.why ?? '').slice(0, 500),
      // 문의서 줄을 맨 앞에 ① 견적 ② 엔지니어 확인 ③ 질문만으로 정리하고, AI 초안을 그 아래에 붙인다
      draft: [ticketLinesText(readTicketLines(body.lines)), (body.context?.draft ?? '').slice(0, 2000)].filter(s => s.trim()).join('\n\n').slice(0, 8000),
      thread: threadText(body.context?.thread),
    },
    consent: { use: true, transfer: true, version: CONSENT_VERSION, ts: now.toISOString() },
  };

  const tLines = readTicketLines(body.lines);
  const checks = ticketChecks(tLines);
  /** 접수 뒤 AI 전수 검토 → 문의 기록에 저장 + 같은 메일 대화에 후속 메일 (고객 응답은 기다리지 않는다) */
  const runReview = async (subject: string, msgId: string | false, fileNames: string[]) => {
    if (!process.env.ANTHROPIC_API_KEY) return;
    // 자동 점검 접수는 대화가 있을 때만 검토한다 (접수 경로만 보는 점검에 AI 비용을 쓰지 않게)
    if (entry.form.company.startsWith('[자동 점검]') ? !entry.context.thread : !entry.context.thread && !entry.context.query) return;
    try {
      const review = await reviewInquiry({
        thread: entry.context.thread, query: entry.context.query, lines: ticketLinesText(tLines),
        files: fileNames, lang: entry.lang_name, country: countryOf(req),
      });
      await updateInquiry(entry.no, { review });
      if (mailConfigured()) {
        await sendTicketMail({
          subject: `Re: ${subject}`,
          text: reviewText(review) + `\n관리자 페이지에서 같은 내용을 볼 수 있어요: ${SITE_URL}/admin/inquiries/${entry.no}\n`,
          replyTo: entry.form.email,
          ...(typeof msgId === 'string' && msgId !== 'sent' ? { inReplyTo: msgId } : {}),
        });
      }
    } catch (err) {
      console.error('[api/ticket] review failed', entry.no, (err as Error).message);
      await updateInquiry(entry.no, { reviewError: (err as Error).message.slice(0, 200) }).catch(() => {});
    }
  };
  const inline = readAttachments(body.attachments, body.attachments_skipped);
  const uploaded = readUploaded(body.files_uploaded);
  // 백오피스(/admin/inquiries)용 전체 기록 — 연락처 포함, 비밀번호로만 열람, 400일 뒤 자동 삭제
  const saveFull = (lines: AttLine[]) => saveInquiry({
    no: entry.no, ts: entry.ts, lang: entry.lang, lang_name: entry.lang_name, country: countryOf(req),
    form: entry.form, context: entry.context,
    files: lines.map(l => ({ name: l.name, size: l.size, url: l.url, attached: l.attached })),
    ...(tLines.length ? { lines: tLines, checks } : {}),
    ...(entry.form.company.startsWith('[자동 점검]') ? { test: true } : {}),
    status: 'new', updatedAt: entry.ts,
  });
  const summary = () => recordTicket({
    no: entry.no, ts: entry.ts, country: countryOf(req), lang: entry.lang,
    company: entry.form.company.slice(0, 80), q: maskPII(entry.context.query).slice(0, 160), why: entry.context.why.slice(0, 120),
    ...(entry.form.company.startsWith('[자동 점검]') ? { test: true } : {}),
  });

  // ① 회사 메일로 직접 (2026-11-27부터 기본 — 구글 시트 사용 안 함)
  if (mailConfigured()) {
    const files: MailFile[] = [];
    const lines: AttLine[] = [];
    let budget = MAIL_ATTACH_MAX_BYTES;
    for (const u of uploaded) {
      let attach = false;
      if (u.size > 0 && u.size <= budget) {
        // 저장소에서 미리 받아 붙인다 — 받기에 실패해도 접수는 막지 않고 링크로만 전달
        try {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), 15_000);
          const r = await fetch(u.url, { signal: ctrl.signal });
          clearTimeout(timer);
          if (r.ok) {
            const buf = Buffer.from(await r.arrayBuffer());
            if (buf.length <= budget) {
              budget -= buf.length;
              files.push({ filename: u.name, content: buf, contentType: UPLOAD_TYPES[extOf(u.name)] });
              attach = true;
            }
          }
        } catch {
          /* 링크로만 전달 */
        }
      }
      lines.push({ name: u.name, size: u.size, url: u.url, attached: attach });
    }
    for (const a of inline.ok) {
      const buf = Buffer.from(a.b64, 'base64');
      files.push({ filename: a.name, content: buf, contentType: a.mime });
      lines.push({ name: a.name, size: buf.length, attached: true });
    }
    const replyLang = ['th', 'ar', 'hi'].includes(entry.lang) ? ' → 영어로 회신' : '';
    const subject = `[Tooling Solution] ${ticketTag(tLines)}새 문의 ${entry.no} · ${entry.lang_name}${replyLang}${lines.length ? ` · 첨부 ${lines.length}` : ''}`;
    const sent = await sendTicketMail({
      subject,
      text: buildMessage(entry, { lines, skipped: inline.skipped }, checks),
      replyTo: entry.form.email,
      files,
    });
    if (!sent) {
      console.error('[api/ticket] mail failed', entry.no);
      return bad('delivery_failed', 502);
    }
    after(async () => {
      await Promise.all([summary(), saveFull(lines)]);
      await runReview(subject, sent, lines.map(l => l.name));
    });
    return Response.json({ no: entry.no, delivered: true });
  }

  // ② 예전 방식 (구글 Apps Script) — 메일 설정 전까지만
  if (ticketChannel()) {
    const lines: AttLine[] = [
      ...uploaded.map(u => ({ name: u.name, size: u.size, url: u.url, attached: false })),
      ...inline.ok.map(a => ({ name: a.name, size: Math.round((a.b64.length * 3) / 4), attached: true })),
    ];
    const delivered = await deliverTicket(buildMessage(entry, { lines, skipped: inline.skipped }, checks), entry as unknown as Record<string, unknown>, inline.ok);
    if (!delivered) {
      console.error('[api/ticket] delivery failed', entry.no);
      return bad('delivery_failed', 502);
    }
    after(() => Promise.all([summary(), saveFull(lines)]));
    return Response.json({ no: entry.no, delivered: true });
  }

  // 전달 채널 미설정 — 서버리스(Vercel)에서는 접수할 곳이 없으므로 받지 않는다 (거짓 접수 금지)
  if (process.env.VERCEL) {
    console.error('[api/ticket] TICKET_WEBHOOK_URL not configured');
    return bad('no_channel', 503);
  }
  // 로컬·단일 서버 개발 환경 — 파일로 남기고 "담당자 전달 미확인"으로 표시
  try {
    const dir = path.join(process.cwd(), 'data', 'tickets');
    await mkdir(dir, { recursive: true });
    await appendFile(path.join(dir, 'tickets.jsonl'), JSON.stringify(entry) + '\n', 'utf8');
  } catch (err) {
    console.error('[api/ticket] file store failed', err);
    return bad('no_channel', 503);
  }
  return Response.json({ no: entry.no, delivered: false });
}
