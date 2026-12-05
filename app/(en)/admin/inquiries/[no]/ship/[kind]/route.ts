// 선적 서류 미리보기·내려받기 — /admin/inquiries/<no>/ship/ci · /ship/pl. 관리자 쿠키 필요.
import { isAdminRequest } from '@/lib/adminAuth';
import { getInquiry } from '@/lib/inquiries';
import { buildShipPdf, ciNoOf, hsGuess, plNoOf } from '@/lib/shipDocs';
import { needsRate } from '@/lib/pi';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request, { params }: { params: Promise<{ no: string; kind: string }> }) {
  if (!isAdminRequest(req)) return new Response('Not Found', { status: 404 });
  const { no, kind } = await params;
  if (kind !== 'ci' && kind !== 'pl') return new Response('Not Found', { status: 404 });
  const inq = await getInquiry(no);
  if (!inq?.quote?.items.length) return new Response('견적을 먼저 저장하세요.', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  const ship = inq.ship ?? { cartons: 0, grossKg: 0, dims: '', shipDate: '', hs: hsGuess(inq.quote), marks: '', at: '' };
  if (kind === 'ci' && needsRate(inq.quote)) return new Response('원화가 아닌 통화로 PI를 만들려면 견적 입력의 «적용 환율»을 먼저 넣고 저장하세요.', { status: 400, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  const pdf = await buildShipPdf(kind, inq, inq.quote, ship);
  const name = kind === 'ci' ? ciNoOf(no) : plNoOf(no);
  return new Response(Buffer.from(pdf), { headers: { 'content-type': 'application/pdf', 'content-disposition': `inline; filename="${name}.pdf"`, 'cache-control': 'no-store' } });
}
