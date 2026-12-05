'use client';

// 작업증명 클라이언트 — 챌린지를 미리 받아 백그라운드에서 풀어 두고, 문의·접수 요청에 x-pow 헤더로 붙인다.
// 사람은 기다리지 않는다: 페이지를 보는 동안 풀고, 한 번 쓰면 바로 다음 것을 준비한다.
// 풀이는 순수 JS SHA-256(lib/powSolve.ts) — 보통 수십 ms라 바로 보내도 기다림이 거의 없다.

import { solvePow } from './powSolve';

interface Solved {
  header: string | null; // null = 서버가 작업증명을 쓰지 않음
}

let pending: Promise<Solved> | null = null;

async function fetchAndSolve(): Promise<Solved> {
  try {
    const res = await fetch('/api/challenge', { cache: 'no-store' });
    if (!res.ok) return { header: null };
    const data = (await res.json()) as { pow?: boolean; c?: string; bits?: number };
    if (!data.pow || !data.c || !data.bits) return { header: null };
    return { header: await solvePow(data.c, data.bits) };
  } catch {
    return { header: null };
  }
}

/** 다음 요청용 풀이를 미리 준비한다 (중복 호출 무시) */
export function prefetchPow(): void {
  if (!pending) pending = fetchAndSolve();
}

/** 요청에 붙일 x-pow 헤더 값 — 쓰고 나면 다음 것을 바로 준비한다 */
export async function takePow(): Promise<string | null> {
  prefetchPow();
  const solved = await pending!;
  pending = null;
  prefetchPow();
  return solved.header;
}

/** 서버가 풀이를 거절했을 때(만료·재사용) — 캐시를 버리고 새로 받는다 */
export function resetPow(): void {
  pending = null;
}
