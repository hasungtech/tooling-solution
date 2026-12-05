// PI 미리보기·내려받기 — 저장된 견적(단가)으로 PDF를 만든다. 관리자 쿠키 필요.
import { isAdminRequest } from '@/lib/adminAuth';
import { getInquiry, piNoOf } from '@/lib/inquiries';
import { buildPiPdf, needsRate } from '@/lib/pi';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request, { params }: { params: Promise<{ no: string }> }) {
  if (!isAdminRequest(req)) return new Response('Not Found', { status: 404 });
  const { no } = await params;
  const inq = await getInquiry(no);
  if (!inq?.quote) return new Response('견적(단가)을 먼저 저장하세요.', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  if (needsRate(inq.quote)) return new Response('원화가 아닌 통화로 PI를 만들려면 견적 입력의 «적용 환율»을 먼저 넣고 저장하세요.', { status: 400, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  const piNo = piNoOf(no);
  const pdf = await buildPiPdf(inq, inq.quote, piNo);
  return new Response(Buffer.from(pdf), {
    headers: { 'content-type': 'application/pdf', 'content-disposition': `inline; filename="${piNo}.pdf"`, 'cache-control': 'no-store' },
  });
}
