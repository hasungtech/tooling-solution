// 고객 첨부 파일 직접 업로드 (Vercel Blob) — 큰 도면도 받기 위해 파일은 이 서버를 거치지 않고 저장소로 바로 올라간다.
// 이 경로는 «업로드 허가증»만 발급한다: 형식·크기 검사, IP당 한도. 저장소 연결(BLOB_READ_WRITE_TOKEN)이 없으면 503.
// 파일은 180일 뒤 자동 삭제. 주소에 무작위 꼬리가 붙어 추측할 수 없고, 담당자 메일로만 전달된다.
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { limitIp } from '@/lib/ratelimit';
import { UPLOAD_MAX_BYTES, UPLOAD_TYPES } from '@/lib/uploads';

export const runtime = 'nodejs';

/** 업로드 가능 여부 (저장소 연결 확인) — 브라우저가 올리기 전에 묻는다 */
export async function GET() {
  return Response.json({ ready: !!process.env.BLOB_READ_WRITE_TOKEN }, { headers: { 'cache-control': 'no-store' } });
}

export async function POST(req: Request) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return Response.json({ error: 'not_configured' }, { status: 503 });
  let body: HandleUploadBody;
  try {
    body = (await req.json()) as HandleUploadBody;
  } catch {
    return Response.json({ error: 'invalid body' }, { status: 400 });
  }
  // 허가증 요청에만 한도 (업로드 완료 알림은 Vercel이 보낸다)
  if (body.type === 'blob.generate-client-token') {
    const rl = await limitIp(req, 'upload', 30, 200);
    if (!rl.ok) return Response.json({ error: 'rate limited' }, { status: 429 });
  }
  try {
    const res = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async pathname => {
        if (!pathname.startsWith('inquiries/')) throw new Error('bad path');
        return {
          allowedContentTypes: Object.values(UPLOAD_TYPES),
          maximumSizeInBytes: UPLOAD_MAX_BYTES,
          addRandomSuffix: true,
          ttlDays: 180,
        };
      },
    });
    return Response.json(res);
  } catch (err) {
    console.error('[api/upload]', err);
    return Response.json({ error: 'rejected' }, { status: 400 });
  }
}
