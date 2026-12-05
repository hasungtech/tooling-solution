// 작업증명 챌린지 발급 — 브라우저가 문의 입력 중에 미리 받아 풀어 둔다 (lib/powClient.ts).

import { issueChallenge, powEnabled } from '@/lib/security';
import { limitIp } from '@/lib/ratelimit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const rl = await limitIp(req, 'challenge', 60, 2000);
  if (!rl.ok) {
    return Response.json({ error: 'rate limited' }, { status: 429, headers: { 'retry-after': String(rl.retryAfter) } });
  }
  if (!powEnabled()) return Response.json({ pow: false }, { headers: { 'cache-control': 'no-store' } });
  return Response.json({ pow: true, ...issueChallenge() }, { headers: { 'cache-control': 'no-store' } });
}
