// 백오피스 — 문의 목록 (/admin/inquiries)
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/adminAuth';
import { countryKo } from '@/lib/geo';
import { customerAnswered, expiryOf, isStaleNew } from '@/lib/followup';
import { listInquiries, STATUS_KO, type Inquiry, type InquiryStatus } from '@/lib/inquiries';
import { lastOps, runOps } from '@/lib/ops';
import { AdminNav, btn, btnPrimary, card, kst, page, small, td, th } from '../ui';

export const maxDuration = 300;

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '문의 관리 | Tooling Solution', robots: { index: false, follow: false } };

const STATUS_COLOR: Record<InquiryStatus, string> = { new: '#c64a1f', drafting: '#9a6700', replied: '#1a56db', won: '#22663d', hold: '#5b6372' };

async function runNow() {
  'use server';
  if (!(await isAdmin())) redirect('/admin/usage?next=inquiries');
  const r = await runOps({ force: true, mail: false });
  redirect(`/admin/inquiries?ops=${'skipped' in r ? 'wait' : 'done'}`);
}

export default async function InquiriesPage({ searchParams }: { searchParams: Promise<{ s?: string; test?: string; ops?: string }> }) {
  if (!(await isAdmin())) redirect('/admin/usage?next=inquiries');
  const { s, test, ops } = await searchParams;
  const last = await lastOps();
  const all = await listInquiries(200);
  const rows = all.filter(q => (test ? true : !q.test)).filter(q => (s ? q.status === s : true));
  const count = (st: InquiryStatus) => all.filter(q => !q.test && q.status === st).length;
  const chip = (on: boolean): React.CSSProperties => ({ padding: '5px 10px', borderRadius: 999, border: '1px solid #cfd4dc', textDecoration: 'none', fontSize: 13, color: on ? '#fff' : '#1a1f2b', background: on ? '#1a1f2b' : '#fff' });

  return (
    <main style={page}>
      <AdminNav at="inquiries" />
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center', marginBottom: 6 }}>
        <h1 style={{ fontSize: 22, margin: 0 }}>문의 관리</h1>
        <Link href="/admin/inquiries/new" style={{ ...btnPrimary, textDecoration: 'none' }}>＋ 새 PI 만들기 (직접 작성)</Link>
      </div>
      <p style={{ ...small, margin: '0 0 14px' }}>사이트로 들어온 견적 요청입니다 (2026-11-27 이후 접수분). 같은 내용이 회사 메일로도 갑니다. 문의를 눌러 단가를 넣으면 AI가 회신 메일과 Proforma Invoice를 만들어 줍니다.</p>
      <div style={{ ...card, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginBottom: 12, padding: '8px 12px' }}>
        <span style={{ fontSize: 14 }}>
          <b>매일 자동 점검</b> (09:07 한국) — 고객 답장 붙이기 · 팔로업 초안 · 24시간 미처리 알림.{' '}
          {last ? <span style={small}>마지막 {kst(last.at)} · 메일함 {last.inbox} · 새 답장 {last.replies} · 초안 {last.drafts} · 미처리 {last.stale}{last.errors.length ? ` · 오류 ${last.errors.length}` : ''}</span> : <span style={small}>아직 실행 기록 없음</span>}
          {ops === 'done' && <b style={{ color: '#22663d' }}> · 방금 확인했습니다</b>}{ops === 'wait' && <b style={{ color: '#9a6700' }}> · 10분 안에 이미 확인했습니다</b>}
        </span>
        <form action={runNow}><button type="submit" style={btn}>지금 확인</button></form>
      </div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
        <Link href="/admin/inquiries" style={chip(!s)}>전체</Link>
        {(Object.keys(STATUS_KO) as InquiryStatus[]).map(st => (
          <Link key={st} href={`/admin/inquiries?s=${st}`} style={chip(s === st)}>{STATUS_KO[st]} {count(st)}</Link>
        ))}
      </div>
      {rows.length ? (
        <div style={{ overflowX: 'auto', border: '1px solid #e3e6ec', borderRadius: 10 }}>
          <table style={{ borderCollapse: 'collapse', width: '100%' }}>
            <thead><tr><th style={th}>접수(한국)</th><th style={th}>상태</th><th style={th}>나라·언어</th><th style={th}>회사 / 담당자</th><th style={th}>요청</th><th style={th}>첨부</th></tr></thead>
            <tbody>
              {rows.map(q => (
                <tr key={q.no}>
                  <td style={{ ...td, whiteSpace: 'nowrap' }}><Link href={`/admin/inquiries/${q.no}`} style={{ color: '#1a56db', fontWeight: 600 }}>{q.no}</Link><br /><span style={small}>{kst(q.ts)}</span></td>
                  <td style={{ ...td, whiteSpace: 'nowrap' }}><span style={{ color: STATUS_COLOR[q.status], fontWeight: 600 }}>{STATUS_KO[q.status]}</span>{q.test && <span style={small}> · 점검</span>}{q.manual && <span style={small}> · 직접 작성</span>}<Badges q={q} /></td>
                  <td style={td}>{q.country ? countryKo(q.country) : '—'}<br /><span style={small}>{q.lang}</span></td>
                  <td style={td}>{q.form.company || '—'}<br /><span style={small}>{q.form.name}</span></td>
                  <td style={{ ...td, maxWidth: 380 }}>{(q.context.query || q.context.why || (q.quote?.items.map(i => i.desc).join(', ') ?? '')).slice(0, 140)}</td>
                  <td style={td}>{q.files.length || ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={card}><p style={{ margin: 0, ...small }}>해당하는 문의가 없습니다.</p></div>
      )}
      <p style={{ ...small, marginTop: 12 }}><Link href={test ? '/admin/inquiries' : '/admin/inquiries?test=1'} style={{ color: '#5b6372' }}>{test ? '자동 점검 접수 숨기기' : '자동 점검 접수도 보기'}</Link></p>
    </main>
  );
}

function Badges({ q }: { q: Inquiry }) {
  const b: [string, string][] = [];
  const ex = q.status === 'replied' ? expiryOf(q) : null;
  if (customerAnswered(q)) b.push(['새 답장', '#1a56db']);
  if (q.followup) b.push(['팔로업 준비', '#9a6700']);
  if (ex?.state === 'expiring') b.push([`만료 ${ex.daysLeft}일 전`, '#9a6700']);
  if (ex?.state === 'expired') b.push(['견적 만료', '#b42318']);
  if (isStaleNew(q)) b.push(['24시간+', '#b42318']);
  return <>{b.map(([t, c]) => <span key={t} style={{ display: 'inline-block', marginLeft: 4, marginTop: 2, padding: '1px 6px', borderRadius: 999, border: `1px solid ${c}`, color: c, fontSize: 11 }}>{t}</span>)}</>;
}
