// 백오피스 — 방문 → 견적 문의 깔때기 (/admin/funnel). 숫자는 «그 단계까지 온 방문 수»(탭 세션당 한 번).
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/adminAuth';
import { PAGES, PAGE_KO, STEPS, STEP_KO, type Step } from '@/lib/funnel';
import { readFunnel } from '@/lib/funnelServer';
import { AdminNav, card, page, small, td, th } from '../ui';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '방문 → 문의 | Tooling Solution', robots: { index: false, follow: false } };

const MAIN: Step[] = ['visit', 'ask', 'answer', 'sheet_add', 'send_open', 'form_view', 'submit', 'ticket_ok'];
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 1000) / 10}%` : '—');

export default async function FunnelPage({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  if (!(await isAdmin())) redirect('/admin/usage?next=inquiries');
  const days = Math.min(90, Math.max(1, Number((await searchParams).d) || 14));
  const data = await readFunnel(days);
  const rows = data.flatMap(d => d.rows);
  const sum = (f: (r: (typeof rows)[number]) => boolean) => rows.filter(f).reduce((a, r) => a + r.n, 0);
  const tot = Object.fromEntries(STEPS.map(s => [s, sum(r => r.step === s)])) as Record<Step, number>;
  // 가장 많이 빠지는 단계
  let worst: [Step, Step, number] | null = null;
  for (let i = 1; i < MAIN.length; i++) {
    const a = tot[MAIN[i - 1]], b = tot[MAIN[i]];
    if (a >= 5) { const drop = 1 - b / a; if (!worst || drop > worst[2]) worst = [MAIN[i - 1], MAIN[i], drop]; }
  }
  return (
    <main style={page}>
      <AdminNav at="funnel" />
      <h1 style={{ fontSize: 22, margin: '0 0 4px' }}>방문 → 견적 문의</h1>
      <p style={{ ...small, margin: '0 0 12px' }}>
        최근 {days}일 ({[7, 14, 30, 90].map(n => <a key={n} href={`?d=${n}`} style={{ marginRight: 6, color: n === days ? '#1a1f2b' : '#1a56db' }}>{n}일</a>)}) · 숫자는 그 단계까지 온 <b>방문 수</b>(탭 하나당 한 번). 쿠키·개인정보 없이 숫자만, 검색 로봇·자동 점검 제외.
      </p>
      {worst && <div style={{ ...card, background: '#fffaeb', borderColor: '#fedf89', marginBottom: 12 }}>가장 많이 빠지는 곳: <b>{STEP_KO[worst[0]]} → {STEP_KO[worst[1]]}</b> ({Math.round(worst[2] * 100)}% 이탈)</div>}
      <div style={{ overflowX: 'auto', border: '1px solid #e3e6ec', borderRadius: 10, marginBottom: 16 }}>
        <table style={{ borderCollapse: 'collapse', width: '100%' }}>
          <thead><tr><th style={th}>단계</th><th style={th}>방문 수</th><th style={th}>앞 단계 대비</th><th style={th}>방문 대비</th></tr></thead>
          <tbody>
            {MAIN.map((s, i) => (
              <tr key={s}><td style={td}>{STEP_KO[s]}</td><td style={{ ...td, fontWeight: 700 }}>{tot[s]}</td><td style={td}>{i ? pct(tot[s], tot[MAIN[i - 1]]) : ''}</td><td style={td}>{pct(tot[s], tot.visit)}</td></tr>
            ))}
            <tr><td style={{ ...td, color: '#b42318' }}>{STEP_KO.ask_fail}</td><td style={td}>{tot.ask_fail}</td><td style={td} /><td style={td} /></tr>
            <tr><td style={{ ...td, color: '#b42318' }}>{STEP_KO.ticket_fail}</td><td style={td}>{tot.ticket_fail}</td><td style={td} /><td style={td} /></tr>
          </tbody>
        </table>
      </div>
      <h2 style={{ fontSize: 16 }}>첫 도착 페이지별</h2>
      <div style={{ overflowX: 'auto', border: '1px solid #e3e6ec', borderRadius: 10, marginBottom: 16 }}>
        <table style={{ borderCollapse: 'collapse', width: '100%' }}>
          <thead><tr><th style={th}>도착</th>{MAIN.map(s => <th key={s} style={th}>{STEP_KO[s]}</th>)}</tr></thead>
          <tbody>{PAGES.filter(p => sum(r => r.page === p && r.step === 'visit')).map(p => (
            <tr key={p}><td style={td}>{PAGE_KO[p]}</td>{MAIN.map(s => <td key={s} style={td}>{sum(r => r.page === p && r.step === s)}</td>)}</tr>
          ))}</tbody>
        </table>
      </div>
      <h2 style={{ fontSize: 16 }}>날짜별</h2>
      <div style={{ overflowX: 'auto', border: '1px solid #e3e6ec', borderRadius: 10 }}>
        <table style={{ borderCollapse: 'collapse', width: '100%' }}>
          <thead><tr><th style={th}>날짜 (UTC)</th>{MAIN.map(s => <th key={s} style={th}>{STEP_KO[s]}</th>)}</tr></thead>
          <tbody>{data.map(d => (
            <tr key={d.date}><td style={td}>{d.date}</td>{MAIN.map(s => <td key={s} style={td}>{d.rows.filter(r => r.step === s).reduce((a, r) => a + r.n, 0) || ''}</td>)}</tr>
          ))}</tbody>
        </table>
      </div>
    </main>
  );
}
