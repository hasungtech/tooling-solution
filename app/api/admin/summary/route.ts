// 운영 요약 (운영자 전용) — 최근 견적 요청·AI 문의·사용량을 JSON으로.
// 인증: 요청 헤더 X-Dashboard-Key = Vercel 환경 변수 DASHBOARD_KEY (대시보드 비밀번호와 같다). 없거나 틀리면 404.
// 연락처(이름·이메일·전화)는 여기에 없다 — 원본은 구글 시트 «접수».
import { createHash, timingSafeEqual } from 'node:crypto';
import { clientIp, rateLimit } from '@/lib/ratelimit';
import { readRecent, readTickets, readUsage } from '@/lib/usage';
import { getInquiry } from '@/lib/inquiries';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const h = (s: string) => createHash('sha256').update(s).digest();

export async function GET(req: Request) {
  const key = (process.env.DASHBOARD_KEY ?? '').trim();
  // 앞뒤 공백·«Bearer » 앞말은 무시한다 (비밀번호 관리 도구가 붙이는 경우)
  const given = (req.headers.get('x-dashboard-key') ?? '').trim().replace(/^bearer\s+/i, '').trim();
  // 추측 차단 — IP당 10분에 10회
  if (!(await rateLimit(`dashapi:${clientIp(req)}`, 10, 10 * 60_000)).ok) return new Response('Too Many Requests', { status: 429 });
  // 어느 쪽 문제인지만 구분 (값은 드러내지 않는다): 헤더 없음 / 서버 설정 없음 / 불일치
  if (!given) return new Response('Not Found (no key)', { status: 404 });
  if (!key) return new Response('Not Found (not configured)', { status: 404 });
  if (!timingSafeEqual(h(given), h(key))) return new Response('Not Found', { status: 404 });

  // ?review=<접수번호> — 그 문의의 AI 검토·확인할 것·문의서만 (연락처 없음)
  const rno = new URL(req.url).searchParams.get('review');
  if (rno) {
    const inq = /^(?:TS|OR)-\d{8}-[A-Z0-9]{4}$/.test(rno) ? await getInquiry(rno) : null;
    if (!inq) return Response.json({ error: 'not_found' }, { status: 404, headers: { 'cache-control': 'no-store' } });
    return Response.json({ no: inq.no, test: !!inq.test, checks: inq.checks ?? [], lines: inq.lines ?? [], review: inq.review ?? null, reviewError: inq.reviewError ?? null }, { headers: { 'cache-control': 'no-store' } });
  }

  const [tickets, recent, days] = await Promise.all([readTickets(50), readRecent(50), readUsage(31)]);
  const sum = (f: (d: NonNullable<typeof days>[number]) => number, n: number) => (days ?? []).slice(0, n).reduce((a, d) => a + f(d), 0);
  return Response.json(
    {
      now: new Date().toISOString(),
      tickets: tickets.filter(t => !t.test),
      test_tickets: tickets.filter(t => t.test).length,
      ai_recent: recent,
      usage: days && {
        today: { ai: days[0].calls, usd: +days[0].usd.toFixed(3) },
        last7: { ai: sum(d => d.calls, 7), usd: +sum(d => d.usd, 7).toFixed(3) },
        last30: { ai: sum(d => d.calls, 30), usd: +sum(d => d.usd, 30).toFixed(3) },
        by_day: days.slice(0, 14).map(d => ({ date: d.date, ai: d.calls, usd: +d.usd.toFixed(3), countries: d.countries })),
      },
    },
    { headers: { 'cache-control': 'no-store' } }
  );
}
