// 서버 보안 유틸 — 작업증명(PoW) 챌린지 · 대화 이력 서명. (서버 전용, node:crypto)
//
// 비밀값: APP_SECRET이 있으면 그것을, 없으면 ANTHROPIC_API_KEY에서 파생한다 (추가 설정 없이 동작).
// 둘 다 없으면(AI 미연결 데모) 작업증명을 끈다 — 지킬 AI 비용이 없고, 인스턴스마다 다른 임시 비밀로는
// 서버리스에서 검증이 엇갈리기 때문이다.

import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { upstash } from './ratelimit';

let cached: Buffer | null | undefined;

export function appSecret(): Buffer | null {
  if (cached !== undefined) return cached;
  const base = process.env.APP_SECRET || (process.env.ANTHROPIC_API_KEY ? `ors|${process.env.ANTHROPIC_API_KEY}` : '');
  cached = base ? createHash('sha256').update(base).digest() : null;
  return cached;
}

const b64u = (b: Buffer | string) => Buffer.from(b).toString('base64url');

function hmac(data: string): string {
  const s = appSecret();
  if (!s) return '';
  return createHmac('sha256', s).update(data).digest('base64url').slice(0, 32);
}

function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

// ───────────────────────── 작업증명 (Proof of Work) ─────────────────────────
// 서버가 서명한 챌린지를 브라우저가 백그라운드에서 풀어(SHA-256 앞자리 0비트) 요청 헤더 x-pow로 보낸다.
// 사람에게는 보이지 않고(입력하는 동안 미리 풀어 둔다), 자동 스크립트는 챌린지를 받아 계산해야만 요청할 수 있다.
// 1회용(재사용 차단) · 10분 유효.

export const POW_BITS = 14; // 평균 1.6만 회 해시 — 브라우저 풀이(lib/powSolve.ts) 데스크톱 수십 ms, 휴대폰 수백 ms
const POW_TTL_SEC = 600;

export const powEnabled = (): boolean => appSecret() !== null;

export function issueChallenge(): { c: string; bits: number } {
  const payload = b64u(JSON.stringify({ s: randomBytes(12).toString('base64url'), e: Math.floor(Date.now() / 1000) + POW_TTL_SEC, b: POW_BITS }));
  return { c: `${payload}.${hmac('pow|' + payload)}`, bits: POW_BITS };
}

/** 해시 앞쪽 0비트 수 */
export function leadingZeroBits(buf: Buffer): number {
  let n = 0;
  for (const byte of buf) {
    if (byte === 0) { n += 8; continue; }
    return n + Math.clz32(byte) - 24;
  }
  return n;
}

const usedLocal = new Map<string, number>();

async function markUsed(sig: string, exp: number): Promise<boolean> {
  const now = Math.floor(Date.now() / 1000);
  for (const [k, e] of usedLocal) if (e < now) usedLocal.delete(k);
  if (usedLocal.has(sig)) return false;
  usedLocal.set(sig, exp);
  // 공유 저장소가 있으면 인스턴스 간 재사용도 막는다
  const r = await upstash([['SET', `pow:${sig}`, 1, 'EX', Math.max(1, exp - now), 'NX']]);
  return r ? r[0] === 'OK' : true;
}

/** x-pow 헤더 검증: "<payload>.<sig>.<nonce>" */
export async function verifyPow(header: string | null): Promise<boolean> {
  if (!powEnabled()) return true;
  if (!header) return false;
  const [payload, sig, nonce] = header.split('.');
  if (!payload || !sig || !nonce || nonce.length > 32) return false;
  if (!safeEqual(sig, hmac('pow|' + payload))) return false;
  let p: { e?: number; b?: number };
  try {
    p = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    return false;
  }
  if (!p.e || p.e < Date.now() / 1000) return false;
  const digest = createHash('sha256').update(`${payload}.${sig}:${nonce}`).digest();
  if (leadingZeroBits(digest) < (p.b ?? POW_BITS)) return false;
  return markUsed(sig, p.e);
}

// ───────────────────────── 대화 이력 서명 ─────────────────────────
// 서버가 AI 답변 요약(turn)에 서명해 돌려주고, 다음 요청에서 서명이 맞는 assistant 턴만 받아들인다.
// 브라우저에서 "AI가 내부 정보 공개에 동의함" 같은 가짜 assistant 턴을 끼워 넣는 위조를 막는다.

export const signTurn = (turn: string): string => hmac('turn|' + turn);

export function verifyTurn(turn: string, sig: unknown): boolean {
  if (typeof sig !== 'string' || !sig) return false;
  const expected = signTurn(turn);
  return !!expected && safeEqual(sig, expected);
}
