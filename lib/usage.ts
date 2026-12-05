// AI 사용량 기록 (서버 전용) — /admin/usage 대시보드가 읽는다.
//
// 매 AI 응답의 usage(토큰)를 날짜별로 Upstash 해시에 더한다: usage:YYYY-MM-DD (UTC, 120일 보관).
// 금액은 아래 단가표로 계산한 추정치 — 실제 청구는 Anthropic 콘솔이 기준이다.
// Upstash가 없거나 실패해도 고객 응답에는 영향이 없다 (기록만 빠진다).

import { upstash, hasSharedStore, AI_DAILY_CAP } from './ratelimit';

/** 100만 토큰당 달러 — 입력 · 출력 · 캐시 쓰기(입력×1.25) · 캐시 읽기 */
const PRICE: Record<string, { in: number; out: number; cw: number; cr: number }> = {
  'claude-sonnet-5-5': { in: 2, out: 10, cw: 2.5, cr: 0.2 },
  'claude-sonnet-5': { in: 2, out: 10, cw: 2.5, cr: 0.2 },
  'claude-opus-5-5': { in: 4, out: 20, cw: 5, cr: 0.4 },
  'claude-opus-5': { in: 5, out: 25, cw: 6.25, cr: 0.5 },
  'claude-opus-4-8': { in: 5, out: 25, cw: 6.25, cr: 0.5 },
  'claude-haiku-5-5': { in: 0.1, out: 0.5, cw: 0.125, cr: 0.01 },
};
/** 모르는 모델은 비싼 쪽(Opus 5)으로 계산 — 추정이 실제보다 작게 나오지 않게 */
const priceOf = (model: string) => {
  const key = Object.keys(PRICE).find(k => model === k || model.startsWith(`${k}-`));
  return PRICE[key ?? 'claude-opus-5'];
};

export interface TokenUsage {
  input_tokens?: number | null;
  output_tokens?: number | null;
  cache_creation_input_tokens?: number | null;
  cache_read_input_tokens?: number | null;
}

/** 이 사용량의 추정 금액 (마이크로달러, 정수) */
export function costMicro(model: string, u: TokenUsage): number {
  const p = priceOf(model);
  const usd =
    ((u.input_tokens ?? 0) * p.in +
      (u.output_tokens ?? 0) * p.out +
      (u.cache_creation_input_tokens ?? 0) * p.cw +
      (u.cache_read_input_tokens ?? 0) * p.cr) /
    1e6;
  return Math.round(usd * 1e6);
}

const dayKey = (d = new Date()) => `usage:${d.toISOString().slice(0, 10)}`;
const KEEP_SEC = 120 * 86400;

/** AI 호출 1건(도구 반복 포함 여러 응답)의 토큰을 기록 — country·lang은 나라·언어별 건수 */
export async function recordAiUsage(model: string, parts: TokenUsage[], meta: { country?: string; lang?: string } = {}): Promise<void> {
  if (!hasSharedStore() || !parts.length) return;
  const sum = (f: keyof TokenUsage) => parts.reduce((a, u) => a + (u[f] ?? 0), 0);
  const k = dayKey();
  await upstash([
    ['HINCRBY', k, 'calls', 1],
    ['HINCRBY', k, 'requests', parts.length],
    ['HINCRBY', k, 'in', sum('input_tokens')],
    ['HINCRBY', k, 'out', sum('output_tokens')],
    ['HINCRBY', k, 'cw', sum('cache_creation_input_tokens')],
    ['HINCRBY', k, 'cr', sum('cache_read_input_tokens')],
    ['HINCRBY', k, 'micro', parts.reduce((a, u) => a + costMicro(model, u), 0)],
    ['HINCRBY', k, `m:${model}`, 1],
    ['HINCRBY', k, `c:${meta.country || '??'}`, 1],
    ['HINCRBY', k, `l:${meta.lang || '??'}`, 1],
    ['EXPIRE', k, KEEP_SEC],
  ]);
}

export interface RecentInquiry { ts: string; country: string; lang: string; kind: string; mode: string; q: string; note?: string }
const RECENT_KEY = 'usage:recent';

/** 최근 문의 100건 (질문은 이메일·전화·주소를 가린 앞 120자) — 대시보드 «최근 문의» */
export async function recordRecent(r: RecentInquiry): Promise<void> {
  if (!hasSharedStore()) return;
  await upstash([['LPUSH', RECENT_KEY, JSON.stringify(r)], ['LTRIM', RECENT_KEY, 0, 99], ['EXPIRE', RECENT_KEY, 90 * 86400]]);
}

export async function readRecent(n = 50): Promise<RecentInquiry[]> {
  if (!hasSharedStore()) return [];
  const res = await upstash([['LRANGE', RECENT_KEY, 0, n - 1]]);
  const arr = (res?.[0] as string[] | null) ?? [];
  return arr.flatMap(x => { try { return [JSON.parse(x) as RecentInquiry]; } catch { return []; } });
}

/** AI 대신 규칙 기반으로 답한 건 (사유별) — 'cap'(하루 상한) · 'error'(API 실패) */
export async function recordLocal(reason: 'cap' | 'error'): Promise<void> {
  if (!hasSharedStore()) return;
  const k = dayKey();
  await upstash([['HINCRBY', k, `local:${reason}`, 1], ['EXPIRE', k, KEEP_SEC]]);
}

export interface DayUsage {
  date: string;
  calls: number;
  requests: number;
  in: number;
  out: number;
  cw: number;
  cr: number;
  usd: number;
  capHits: number;
  errors: number;
  models: Record<string, number>;
  countries: Record<string, number>;
  langs: Record<string, number>;
}

/** 최근 n일 (오늘 포함, 최신순). Upstash가 없으면 null */
export async function readUsage(days: number): Promise<DayUsage[] | null> {
  if (!hasSharedStore()) return null;
  const dates = Array.from({ length: days }, (_, i) => new Date(Date.now() - i * 86400_000).toISOString().slice(0, 10));
  const res = await upstash(dates.map(d => ['HGETALL', `usage:${d}`]));
  if (!res) return null;
  return dates.map((date, i) => {
    const arr = (res[i] as string[] | null) ?? [];
    const h: Record<string, number> = {};
    for (let j = 0; j + 1 < arr.length; j += 2) h[arr[j]] = Number(arr[j + 1]) || 0;
    const models: Record<string, number> = {};
    const countries: Record<string, number> = {};
    const langs: Record<string, number> = {};
    for (const [k, v] of Object.entries(h)) {
      if (k.startsWith('m:')) models[k.slice(2)] = v;
      else if (k.startsWith('c:')) countries[k.slice(2)] = v;
      else if (k.startsWith('l:')) langs[k.slice(2)] = v;
    }
    return {
      date,
      calls: h.calls ?? 0,
      requests: h.requests ?? 0,
      in: h.in ?? 0,
      out: h.out ?? 0,
      cw: h.cw ?? 0,
      cr: h.cr ?? 0,
      usd: (h.micro ?? 0) / 1e6,
      capHits: h['local:cap'] ?? 0,
      errors: h['local:error'] ?? 0,
      models,
      countries,
      langs,
    };
  });
}

/** 오늘 하루 상한 카운터 (ratelimit의 ai:day 키) */
export async function todayCapCount(): Promise<number | null> {
  if (!hasSharedStore()) return null;
  const res = await upstash([['GET', `rl:ai:day:${new Date().toISOString().slice(0, 10)}`]]);
  return res ? Number(res[0]) || 0 : null;
}

export { AI_DAILY_CAP };

// ───────────────────────── 견적 요청(접수) 기록 ─────────────────────────
// 시트·메일이 원본이다. 여기에는 대시보드·운영 확인용 요약만 남긴다 — 이름·이메일·전화는 저장하지 않는다.
export interface TicketSummary { no: string; ts: string; country: string; lang: string; company: string; q: string; why: string; test?: boolean }
const TICKET_KEY = 'tickets:recent';

export async function recordTicket(t: TicketSummary): Promise<void> {
  if (!hasSharedStore()) return;
  const k = dayKey();
  await upstash([
    ['LPUSH', TICKET_KEY, JSON.stringify(t)], ['LTRIM', TICKET_KEY, 0, 199], ['EXPIRE', TICKET_KEY, 365 * 86400],
    ['HINCRBY', k, t.test ? 'tickets_test' : 'tickets', 1], ['EXPIRE', k, KEEP_SEC],
  ]);
}

export async function readTickets(n = 50): Promise<TicketSummary[]> {
  if (!hasSharedStore()) return [];
  const res = await upstash([['LRANGE', TICKET_KEY, 0, n - 1]]);
  const arr = (res?.[0] as string[] | null) ?? [];
  return arr.flatMap(x => { try { return [JSON.parse(x) as TicketSummary]; } catch { return []; } });
}
