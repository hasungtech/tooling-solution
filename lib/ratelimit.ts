// 요청 한도 (서버 전용) — IP별 분당·일일 한도.
//
// 기본은 인스턴스 메모리(베스트 에포트): 서버리스(Vercel)에서는 인스턴스마다 따로 세지만, 한 곳으로 쏟아지는
// 스크립트 반복 호출의 1차 방어선이 된다. UPSTASH_REDIS_REST_URL · UPSTASH_REDIS_REST_TOKEN을 넣으면
// 모든 인스턴스가 같은 카운터를 쓰는 전역 한도로 바뀐다 (Upstash 무료 요금제로 충분, 코드 변경 없음).
// Upstash 호출이 실패하면 메모리 카운터로 내려간다 — 한도 기능 때문에 정상 고객이 막히지 않게.

interface Bucket {
  count: number;
  resetAt: number;
}

const store = new Map<string, Bucket>();
let lastSweep = 0;

/** 만료된 버킷 정리 — 메모리 누수 방지 (요청 시 간헐 실행) */
function sweep(now: number) {
  if (now - lastSweep < 60_000) return;
  lastSweep = now;
  for (const [k, b] of store) {
    if (b.resetAt <= now) store.delete(k);
  }
}

/**
 * 실제 클라이언트 IP — 프록시가 직접 넣는 헤더를 우선한다.
 * X-Forwarded-For의 첫 값은 요청자가 마음대로 적을 수 있어(예: 매 요청 다른 IP) 프록시 없는 서버에서는 한도를
 * 통째로 우회당한다. Vercel은 x-vercel-forwarded-for · x-real-ip를 직접 채우므로 그 값을 먼저 쓴다.
 * 다른 호스팅에서는 리버스 프록시(nginx 등)가 x-real-ip를 덮어쓰게 설정할 것.
 */
export function clientIp(req: Request): string {
  const direct = req.headers.get('x-vercel-forwarded-for') || req.headers.get('x-real-ip');
  if (direct) return direct.split(',')[0].trim().slice(0, 64);
  const xff = req.headers.get('x-forwarded-for');
  if (xff) return (xff.split(',').pop() || '').trim().slice(0, 64) || 'unknown';
  return 'unknown';
}

function memoryLimit(key: string, limit: number, windowMs: number): { ok: boolean; retryAfter: number } {
  const now = Date.now();
  sweep(now);
  const b = store.get(key);
  if (!b || b.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfter: 0 };
  }
  if (b.count >= limit) return { ok: false, retryAfter: Math.ceil((b.resetAt - now) / 1000) };
  b.count++;
  return { ok: true, retryAfter: 0 };
}

// Vercel Storage(Marketplace)로 Upstash를 연결하면 KV_REST_API_* 이름으로 들어온다 — 두 이름 모두 읽는다.
const UPSTASH_URL = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const UPSTASH_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
export const hasSharedStore = (): boolean => !!(UPSTASH_URL && UPSTASH_TOKEN);

/** Upstash REST 파이프라인 — 결과 배열 또는 실패 시 null */
export async function upstash(commands: (string | number)[][]): Promise<unknown[] | null> {
  if (!UPSTASH_URL || !UPSTASH_TOKEN) return null;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 1500);
    const res = await fetch(`${UPSTASH_URL.replace(/\/$/, '')}/pipeline`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${UPSTASH_TOKEN}`, 'content-type': 'application/json' },
      body: JSON.stringify(commands.map(c => c.map(String))),
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as { result?: unknown; error?: string }[];
    return data.map(d => d.result ?? null);
  } catch {
    return null;
  }
}

/**
 * 고정 윈도 카운터. 허용이면 ok:true, 초과면 ok:false + 남은 대기(초).
 * @param key   식별자 (예: `ask:m:1.2.3.4`)
 * @param limit 윈도당 최대 요청 수
 * @param windowMs 윈도 길이(ms)
 */
export async function rateLimit(key: string, limit: number, windowMs: number): Promise<{ ok: boolean; retryAfter: number }> {
  const k = `rl:${key}`;
  const r = await upstash([['SET', k, 0, 'PX', windowMs, 'NX'], ['INCR', k], ['PTTL', k]]);
  if (r && typeof r[1] === 'number') {
    const count = r[1];
    const ttl = typeof r[2] === 'number' && r[2] > 0 ? r[2] : windowMs;
    return count > limit ? { ok: false, retryAfter: Math.ceil(ttl / 1000) } : { ok: true, retryAfter: 0 };
  }
  return memoryLimit(k, limit, windowMs);
}

const MIN = 60_000;
const DAY = 24 * 60 * MIN;

/**
 * 하루 AI 호출 총량 상한 (모든 방문자 합계, UTC 날짜 기준) — 여러 IP로 나눠 퍼붓는 공격도 하루 요금을 넘지 못하게 한다.
 * 상한을 넘으면 AI 대신 규칙 기반 답변으로 응대한다 (사이트는 멈추지 않는다).
 * Vercel 환경 변수 AI_DAILY_CAP으로 조정 (기본 300회 ≈ Sonnet 5.5 기준 하루 약 $4). 'off'면 상한 없음.
 * Upstash가 없으면 서버 인스턴스마다 따로 센다 — 전역 상한은 Upstash 연결 후 정확해진다.
 */
export const AI_DAILY_CAP: number | null =
  process.env.AI_DAILY_CAP === 'off' ? null : Math.max(1, Number(process.env.AI_DAILY_CAP) || 300);

export async function takeAiBudget(): Promise<boolean> {
  if (AI_DAILY_CAP == null) return true;
  const day = new Date().toISOString().slice(0, 10);
  return (await rateLimit(`ai:day:${day}`, AI_DAILY_CAP, DAY)).ok;
}

/** 분당 + 일일 한도를 함께 건다 — 하나라도 넘으면 거절 */
export async function limitIp(req: Request, scope: string, perMinute: number, perDay: number) {
  const ip = clientIp(req);
  const minute = await rateLimit(`${scope}:m:${ip}`, perMinute, MIN);
  if (!minute.ok) return minute;
  return rateLimit(`${scope}:d:${ip}`, perDay, DAY);
}
