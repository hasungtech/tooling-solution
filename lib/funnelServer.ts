// 깔때기 숫자 읽기 (서버 전용) — 날짜별 Upstash 해시 fn:YYYY-MM-DD (lib/funnel.ts)
import type { PageKind, Step } from './funnel';
import { upstash } from './ratelimit';

const day = (d = 0) => new Date(Date.now() - d * 864e5).toISOString().slice(0, 10);

export interface FunnelDay { date: string; rows: { step: Step; page: PageKind; lang: string; n: number }[] }

export async function readFunnel(days: number): Promise<FunnelDay[]> {
  const dates = Array.from({ length: days }, (_, i) => day(i));
  const r = await upstash(dates.map(d => ['HGETALL', `fn:${d}`]));
  return dates.map((date, i) => {
    const v = (r?.[i] as string[] | null) ?? [];
    const rows: FunnelDay['rows'] = [];
    for (let x = 0; x + 1 < v.length; x += 2) {
      const [step, page, lang] = v[x].split('|');
      rows.push({ step: step as Step, page: page as PageKind, lang, n: Number(v[x + 1]) || 0 });
    }
    return { date, rows };
  });
}

