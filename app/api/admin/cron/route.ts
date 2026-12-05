// 매일 자동 운영 — Vercel Cron이 부른다 (vercel.json). CRON_SECRET이 있으면 Vercel이 보내는 Bearer 값을 확인한다.
// 하루 한 번만 실행되도록 잠금이 있어 여러 번 불려도 같은 일을 두 번 하지 않는다 (lib/ops.ts).
import { isAdminRequest } from '@/lib/adminAuth';
import { runOps } from '@/lib/ops';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get('authorization');
  const fromCron = secret ? auth === `Bearer ${secret}` : /vercel-cron/i.test(req.headers.get('user-agent') ?? '');
  if (!fromCron && !isAdminRequest(req)) return new Response('Not Found', { status: 404 });
  const r = await runOps({ force: !fromCron });
  return Response.json(r, { headers: { 'cache-control': 'no-store' } });
}
