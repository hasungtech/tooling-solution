// 깔때기 숫자 받기·읽기 (lib/funnel.ts). POST: 단계 하나 +1 · GET: 최근 N일 합계 (숫자만, 개인정보 없음)
import { STEPS, PAGES, type Step, type PageKind } from '@/lib/funnel';
import { LANGS } from '@/lib/i18n';
import { clientIp, rateLimit, upstash } from '@/lib/ratelimit';
import { readFunnel, type FunnelDay } from '@/lib/funnelServer';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BOT = /bot|crawl|spider|slurp|headless|lighthouse|playwright|puppeteer|preview|monitor|curl|wget|python|node-fetch/i;
const day = () => new Date().toISOString().slice(0, 10);

export async function POST(req: Request) {
  if (BOT.test(req.headers.get('user-agent') ?? '')) return new Response(null, { status: 204 });
  if (!(await rateLimit(`fn:${clientIp(req)}`, 60, 60_000)).ok) return new Response(null, { status: 204 });
  let j: { step?: string; page?: string; lang?: string };
  try { j = JSON.parse((await req.text()).slice(0, 500)); } catch { return new Response(null, { status: 204 }); }
  if (!STEPS.includes(j.step as Step) || !PAGES.includes(j.page as PageKind) || !(LANGS as readonly string[]).includes(j.lang ?? '')) return new Response(null, { status: 204 });
  const k = `fn:${day()}`;
  await upstash([['HINCRBY', k, `${j.step}|${j.page}|${j.lang}`, 1], ['EXPIRE', k, 200 * 86400]]);
  return new Response(null, { status: 204 });
}

/** 공개 읽기 — 단계별 합계 숫자만 (점검·보고용) */
export async function GET(req: Request) {
  const days = Math.min(90, Math.max(1, Number(new URL(req.url).searchParams.get('days')) || 14));
  const data = await readFunnel(days);
  const sum = (f: (r: FunnelDay['rows'][number]) => boolean) => data.reduce((a, d) => a + d.rows.filter(f).reduce((b, r) => b + r.n, 0), 0);
  const steps = Object.fromEntries(STEPS.map(s => [s, sum(r => r.step === s)]));
  const byLanding = Object.fromEntries(PAGES.map(p => [p, Object.fromEntries(STEPS.map(s => [s, sum(r => r.page === p && r.step === s)]))]));
  const byLang = Object.fromEntries(LANGS.map(l => [l, { visit: sum(r => r.lang === l && r.step === 'visit'), ticket_ok: sum(r => r.lang === l && r.step === 'ticket_ok') }]).filter(([, v]) => (v as { visit: number }).visit));
  const daily = data.map(d => ({ date: d.date, ...Object.fromEntries(STEPS.map(s => [s, d.rows.filter(r => r.step === s).reduce((a, r) => a + r.n, 0)])) }));
  return Response.json({ days, steps, byLanding, byLang, daily }, { headers: { 'cache-control': 'no-store' } });
}
