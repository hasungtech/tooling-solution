// AI 사용량 대시보드 (운영자 전용) — /admin/usage
//
// Vercel 환경 변수 DASHBOARD_KEY(대시보드 비밀번호)가 있어야 열린다. 없으면 «설정 필요» 안내만 보인다.
// 숫자는 lib/usage.ts가 Upstash에 쌓은 토큰 사용량 × 단가표로 낸 추정치 — 실제 청구는 Anthropic 콘솔이 기준.
// 검색엔진 수집 금지(noindex + robots.txt), 사이트맵에 넣지 않는다.

import type { Metadata } from 'next';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { createHash, timingSafeEqual } from 'node:crypto';
import { rateLimit } from '@/lib/ratelimit';
import { AI_DAILY_CAP, readRecent, readTickets, readUsage, todayCapCount, type DayUsage } from '@/lib/usage';
import { countryKo } from '@/lib/geo';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'AI 사용량 | Tooling Solution', robots: { index: false, follow: false } };

const COOKIE = 'ors_dash';
/** 월 예상 금액이 이 값을 넘으면 빨간 경고 (Vercel DASHBOARD_ALERT_USD로 조정, 기본 $30) */
const ALERT_USD = Number(process.env.DASHBOARD_ALERT_USD) || 30;

const token = (key: string) => createHash('sha256').update(`ors-dash|${key.trim()}`).digest('hex'); // lib/adminAuth.ts adminToken과 같아야 한다
function authed(cookie: string | undefined): boolean {
  const key = process.env.DASHBOARD_KEY;
  if (!key || !cookie) return false;
  const a = Buffer.from(cookie);
  const b = Buffer.from(token(key));
  return a.length === b.length && timingSafeEqual(a, b);
}

async function login(form: FormData) {
  'use server';
  const key = process.env.DASHBOARD_KEY;
  const h = await headers();
  const ip = h.get('x-vercel-forwarded-for') || h.get('x-real-ip') || 'unknown';
  // 비밀번호 추측 차단 — IP당 10분에 5회
  if (!(await rateLimit(`dash:${ip}`, 5, 10 * 60_000)).ok) redirect('/admin/usage?e=wait');
  const given = String(form.get('key') ?? '');
  if (!key || token(given.trim()) !== token(key.trim())) redirect('/admin/usage?e=bad');
  (await cookies()).set(COOKIE, token(key), { httpOnly: true, secure: true, sameSite: 'strict', path: '/admin', maxAge: 30 * 86400 });
  redirect(form.get('next') === 'inquiries' ? '/admin/inquiries' : '/admin/usage');
}

async function logout() {
  'use server';
  (await cookies()).delete({ name: COOKIE, path: '/admin' });
  redirect('/admin/usage');
}

const usd = (v: number) => `$${v < 100 ? v.toFixed(2) : v.toFixed(0)}`;
const num = (v: number) => v.toLocaleString('en-US');
const tok = (v: number) => (v >= 1e6 ? `${(v / 1e6).toFixed(2)}M` : v >= 1e3 ? `${(v / 1e3).toFixed(1)}K` : String(v));

const page: React.CSSProperties = { maxWidth: 960, margin: '0 auto', padding: '32px 16px 64px', fontFamily: 'system-ui, -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif', color: '#1a1f2b', background: '#fff', minHeight: '100vh' };
const card: React.CSSProperties = { border: '1px solid #e3e6ec', borderRadius: 12, padding: '16px 18px', background: '#fafbfc' };
const label: React.CSSProperties = { fontSize: 13, color: '#5b6372' };
const big: React.CSSProperties = { fontSize: 28, fontWeight: 700, marginTop: 4, fontVariantNumeric: 'tabular-nums' };
const small: React.CSSProperties = { fontSize: 13, color: '#5b6372', marginTop: 2 };
const th: React.CSSProperties = { textAlign: 'right', padding: '8px 10px', borderBottom: '1px solid #e3e6ec', fontWeight: 600, fontSize: 13, color: '#5b6372', whiteSpace: 'nowrap' };
const td: React.CSSProperties = { textAlign: 'right', padding: '7px 10px', borderBottom: '1px solid #f0f2f5', fontSize: 14, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' };

function Gate({ msg, next }: { msg?: string; next?: string }) {
  return (
    <main style={page}>
      <h1 style={{ fontSize: 24 }}>Tooling Solution 백오피스</h1>
      {msg && <p style={{ color: '#b42318' }}>{msg}</p>}
      <form action={login} style={{ display: 'flex', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
        {next && <input type="hidden" name="next" value={next} />}
        <input name="key" type="password" placeholder="대시보드 비밀번호" autoComplete="current-password" required
          style={{ font: 'inherit', fontSize: 16, padding: '10px 12px', borderRadius: 8, border: '1px solid #cfd4dc', flex: '1 1 220px' }} />
        <button type="submit" style={{ font: 'inherit', fontSize: 16, padding: '10px 18px', borderRadius: 8, border: 0, background: '#1a56db', color: '#fff' }}>열기</button>
      </form>
    </main>
  );
}

export default async function UsagePage({ searchParams }: { searchParams: Promise<{ e?: string; next?: string }> }) {
  if (!process.env.DASHBOARD_KEY) {
    return (
      <main style={page}>
        <h1 style={{ fontSize: 24 }}>AI 사용량 대시보드</h1>
        <p>아직 비밀번호가 설정되지 않았습니다. Vercel → 프로젝트 → Settings → Environment Variables에
          <b> DASHBOARD_KEY</b>(원하는 비밀번호)를 추가하고 다시 배포하면 열립니다.</p>
      </main>
    );
  }
  const { e, next } = await searchParams;
  if (!authed((await cookies()).get(COOKIE)?.value)) {
    return <Gate next={next} msg={e === 'bad' ? '비밀번호가 맞지 않습니다.' : e === 'wait' ? '시도가 너무 많습니다. 10분 뒤 다시 해 주세요.' : undefined} />;
  }

  const [days, capNow, recent, ticketsAll] = await Promise.all([readUsage(62), todayCapCount(), readRecent(50), readTickets(50)]);
  const tickets = ticketsAll.filter(t => !t.test);
  if (!days) {
    return (
      <main style={page}>
        <h1 style={{ fontSize: 24 }}>AI 사용량 대시보드</h1>
        <p>공용 저장소(Upstash)에 연결되지 않아 사용량을 읽을 수 없습니다.</p>
      </main>
    );
  }

  const today = days[0];
  const month = today.date.slice(0, 7);
  const sum = (list: DayUsage[], f: (d: DayUsage) => number) => list.reduce((a, d) => a + f(d), 0);
  const last7 = days.slice(0, 7);
  const thisMonth = days.filter(d => d.date.startsWith(month));
  const prevMonthKey = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5, 7) - 2, 1)).toISOString().slice(0, 7);
  const prevMonth = days.filter(d => d.date.startsWith(prevMonthKey));
  const monthUsd = sum(thisMonth, d => d.usd);
  const dayOfMonth = Number(today.date.slice(8, 10));
  const daysInMonth = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5, 7), 0)).getUTCDate();
  // 이번 달 예상: 최근 7일 하루 평균 × 남은 날 + 지금까지
  const avg7 = sum(last7, d => d.usd) / 7;
  const projected = monthUsd + avg7 * (daysInMonth - dayOfMonth);
  const alert = projected > ALERT_USD;
  const recorded = days.filter(d => d.calls || d.capHits || d.errors);
  const since = recorded.length ? recorded[recorded.length - 1].date : null;

  const chart = days.slice(0, 30).reverse();
  const maxUsd = Math.max(0.01, ...chart.map(d => d.usd));
  const models: Record<string, number> = {};
  for (const d of thisMonth) for (const [m, n] of Object.entries(d.models)) models[m] = (models[m] ?? 0) + n;
  // 최근 30일 나라·언어별 AI 답변 수
  const byCountry: Record<string, number> = {};
  const byLang: Record<string, number> = {};
  for (const d of days.slice(0, 30)) {
    for (const [c, n] of Object.entries(d.countries)) byCountry[c] = (byCountry[c] ?? 0) + n;
    for (const [l, n] of Object.entries(d.langs)) byLang[l] = (byLang[l] ?? 0) + n;
  }
  const sortDesc = (o: Record<string, number>) => Object.entries(o).sort((a, b) => b[1] - a[1]);
  const kst = (iso: string) => new Date(new Date(iso).getTime() + 9 * 3600_000).toISOString().slice(5, 16).replace('T', ' ');
  const cap = AI_DAILY_CAP;
  const capUsed = capNow == null ? null : cap == null ? capNow : Math.min(capNow, cap);

  return (
    <main style={page}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
        <h1 style={{ fontSize: 24, margin: 0 }}><a href="/admin/inquiries" style={{ fontSize: 14, fontWeight: 500, color: '#1a56db', marginRight: 12 }}>← 문의 관리</a>AI 사용량 대시보드</h1>
        <form action={logout}><button type="submit" style={{ font: 'inherit', fontSize: 13, background: 'none', border: 0, color: '#5b6372', textDecoration: 'underline', cursor: 'pointer' }}>로그아웃</button></form>
      </div>
      <p style={{ ...small, marginTop: 6 }}>날짜는 UTC 기준(한국 시간 오전 9시에 바뀜). 금액은 토큰 × 공시 단가로 낸 <b>추정치</b>이며, 실제 청구는 Anthropic 콘솔(console.anthropic.com → Cost)이 기준입니다.{since && ` 기록 시작: ${since}.`}</p>

      {alert && (
        <div style={{ ...card, background: '#fef3f2', borderColor: '#fda29b', color: '#b42318', marginTop: 16 }}>
          이번 달 예상 금액 {usd(projected)}가 경고 기준 {usd(ALERT_USD)}를 넘었습니다. 문의가 늘었는지, 이상한 반복 호출이 있는지 확인해 주세요.
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(200px, 100%), 1fr))', gap: 12, marginTop: 16 }}>
        <div style={card}><div style={label}>오늘</div><div style={big}>{usd(today.usd)}</div><div style={small}>AI 답변 {num(today.calls)}건</div></div>
        <div style={card}><div style={label}>최근 7일</div><div style={big}>{usd(sum(last7, d => d.usd))}</div><div style={small}>AI 답변 {num(sum(last7, d => d.calls))}건 · 하루 평균 {usd(avg7)}</div></div>
        <div style={card}><div style={label}>이번 달 ({month})</div><div style={big}>{usd(monthUsd)}</div><div style={small}>AI 답변 {num(sum(thisMonth, d => d.calls))}건{prevMonth.length ? ` · 지난달 ${usd(sum(prevMonth, d => d.usd))}` : ''}</div></div>
        <div style={{ ...card, ...(alert ? { borderColor: '#fda29b' } : {}) }}><div style={label}>이번 달 예상</div><div style={{ ...big, color: alert ? '#b42318' : undefined }}>{usd(projected)}</div><div style={small}>경고 기준 {usd(ALERT_USD)}</div></div>
      </div>

      <div style={{ ...card, marginTop: 12 }}>
        <div style={label}>오늘 하루 AI 상한</div>
        {cap == null ? (
          <div style={{ marginTop: 6 }}>상한 꺼짐</div>
        ) : (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontVariantNumeric: 'tabular-nums' }}>
              <span>{capUsed == null ? '—' : num(capUsed)} / {num(cap)}회</span>
              <span style={small}>{today.capHits ? `상한 도달 후 규칙 기반 응대 ${num(today.capHits)}건` : '상한 여유 있음'}</span>
            </div>
            <div style={{ height: 8, background: '#e9ecf1', borderRadius: 4, marginTop: 6, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${Math.min(100, ((capUsed ?? 0) / cap) * 100)}%`, background: (capUsed ?? 0) >= cap ? '#d92d20' : '#1a56db' }} />
            </div>
          </>
        )}
      </div>

      <h2 style={{ fontSize: 18, marginTop: 28 }}>최근 30일 추정 금액</h2>
      <div style={{ ...card, padding: '16px 12px 8px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 140 }}>
          {chart.map(d => (
            <div key={d.date} title={`${d.date} · ${usd(d.usd)} · ${d.calls}건`} style={{ flex: 1, height: `${Math.max(d.usd > 0 ? 2 : 0, (d.usd / maxUsd) * 100)}%`, background: d.date === today.date ? '#1a56db' : '#8fb0ef', borderRadius: '3px 3px 0 0' }} />
          ))}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', ...small, marginTop: 6 }}>
          <span>{chart[0].date.slice(5)}</span><span>최고 {usd(maxUsd)}</span><span>{today.date.slice(5)}</span>
        </div>
      </div>

      <h2 style={{ fontSize: 18, marginTop: 28 }}>견적 요청 (최근 50건 · 자동 점검 제외)</h2>
      {tickets.length ? (
        <div style={{ overflowX: 'auto', border: '1px solid #e3e6ec', borderRadius: 12 }}>
          <table style={{ borderCollapse: 'collapse', width: '100%' }}>
            <thead><tr>
              <th style={{ ...th, textAlign: 'left' }}>시각(한국)</th><th style={{ ...th, textAlign: 'left' }}>접수번호</th><th style={{ ...th, textAlign: 'left' }}>나라</th>
              <th style={{ ...th, textAlign: 'left' }}>회사</th><th style={{ ...th, textAlign: 'left' }}>문의</th>
            </tr></thead>
            <tbody>
              {tickets.map(t => (
                <tr key={t.no}>
                  <td style={{ ...td, textAlign: 'left' }}>{kst(t.ts)}</td><td style={{ ...td, textAlign: 'left' }}>{t.no}</td>
                  <td style={{ ...td, textAlign: 'left' }}>{t.country ? countryKo(t.country) : '—'} · {t.lang}</td>
                  <td style={{ ...td, textAlign: 'left' }}>{t.company || '—'}</td>
                  <td style={{ ...td, textAlign: 'left', whiteSpace: 'normal', minWidth: 240, maxWidth: 420 }}>{t.q}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={card}><p style={{ margin: 0, ...small }}>아직 기록이 없습니다. 2026-11-26 배포 이후 견적 요청부터 여기에 보입니다 (연락처는 구글 시트 «접수»에만 있습니다).</p></div>
      )}

      <h2 style={{ fontSize: 18, marginTop: 28 }}>최근 30일 나라·언어</h2>
      <div style={{ ...card }}>
        {sortDesc(byCountry).length ? (
          <>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {sortDesc(byCountry).map(([c, n]) => (
                <span key={c} style={{ border: '1px solid #cfd4dc', borderRadius: 6, padding: '4px 10px', fontSize: 14, background: '#fff' }}>
                  {c === '??' ? '알 수 없음' : countryKo(c)} <b>{n}</b>
                </span>
              ))}
            </div>
            <p style={{ ...small, marginTop: 10 }}>사이트 언어: {sortDesc(byLang).map(([l, n]) => `${l === '??' ? '?' : l} ${n}`).join(' · ')}</p>
          </>
        ) : (
          <p style={{ margin: 0, ...small }}>아직 기록이 없습니다. 나라 기록은 2026-11-13 배포 이후 AI 답변부터 쌓입니다.</p>
        )}
      </div>

      <h2 style={{ fontSize: 18, marginTop: 28 }}>최근 문의 (최대 50건)</h2>
      {recent.length ? (
        <div style={{ overflowX: 'auto', border: '1px solid #e3e6ec', borderRadius: 12 }}>
          <table style={{ borderCollapse: 'collapse', width: '100%' }}>
            <thead>
              <tr>
                <th style={{ ...th, textAlign: 'left' }}>시각(한국)</th><th style={{ ...th, textAlign: 'left' }}>나라</th><th style={{ ...th, textAlign: 'left' }}>언어</th>
                <th style={{ ...th, textAlign: 'left' }}>질문 (연락처는 가림)</th><th style={{ ...th, textAlign: 'left' }}>답변</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((r, i) => (
                <tr key={i}>
                  <td style={{ ...td, textAlign: 'left' }}>{kst(r.ts)}</td>
                  <td style={{ ...td, textAlign: 'left' }}>{r.country ? countryKo(r.country) : '—'}</td>
                  <td style={{ ...td, textAlign: 'left' }}>{r.lang}</td>
                  <td style={{ ...td, textAlign: 'left', whiteSpace: 'normal', minWidth: 260, maxWidth: 420 }}>{r.q}</td>
                  <td style={{ ...td, textAlign: 'left' }}>{r.mode === 'local' ? `규칙 기반${r.note === 'ai-daily-cap' ? '(상한)' : r.note ? '(오류)' : ''}` : 'AI'} · {r.kind}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={card}><p style={{ margin: 0, ...small }}>아직 기록이 없습니다. 2026-11-13 배포 이후 문의부터 여기에 보입니다. 그 전 문의는 구글 시트 «문의 로그» 탭에 있습니다.</p></div>
      )}

      <h2 style={{ fontSize: 18, marginTop: 28 }}>일별 내역</h2>
      <div style={{ overflowX: 'auto', border: '1px solid #e3e6ec', borderRadius: 12 }}>
        <table style={{ borderCollapse: 'collapse', width: '100%' }}>
          <thead>
            <tr>
              <th style={{ ...th, textAlign: 'left' }}>날짜</th><th style={th}>AI 답변</th><th style={th}>API 호출</th>
              <th style={th}>입력</th><th style={th}>출력</th><th style={th}>캐시 읽기</th><th style={th}>추정 금액</th><th style={th}>상한 초과</th><th style={th}>오류</th>
            </tr>
          </thead>
          <tbody>
            {days.slice(0, 31).filter(d => !since || d.date >= since).map(d => (
              <tr key={d.date}>
                <td style={{ ...td, textAlign: 'left' }}>{d.date}</td><td style={td}>{num(d.calls)}</td><td style={td}>{num(d.requests)}</td>
                <td style={td}>{tok(d.in + d.cw)}</td><td style={td}>{tok(d.out)}</td><td style={td}>{tok(d.cr)}</td>
                <td style={{ ...td, fontWeight: 600 }}>{usd(d.usd)}</td><td style={td}>{d.capHits || ''}</td><td style={td}>{d.errors || ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {Object.keys(models).length > 0 && (
        <p style={{ ...small, marginTop: 16 }}>이번 달 사용 모델: {Object.entries(models).map(([m, n]) => `${m} ${num(n)}건`).join(' · ')}</p>
      )}
    </main>
  );
}
