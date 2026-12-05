// 배포 상태 점검 — 브라우저에서 /api/health 를 열면 설정 상태가 JSON으로 나온다.
// 설정됨 여부(true/false)와 규격 수만 보여준다 — 모델명·비밀값·내부 주소는 내놓지 않는다 (공격 정찰 방지).

import { CATALOG_COUNT } from '@/lib/catalog/data';
import { ticketChannel } from '@/lib/notify';
import { mailConfigured } from '@/lib/mailer';
import { AI_DAILY_CAP, hasSharedStore } from '@/lib/ratelimit';
import { powEnabled } from '@/lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  return Response.json(
    {
      ok: true,
      ai: !!process.env.ANTHROPIC_API_KEY, // true = Claude API 활성 / false = 규칙 기반 답변
      tickets: mailConfigured() || !!ticketChannel(), // true = 견적 접수가 담당자에게 전달됨
      ticket_mail: mailConfigured(), // true = 회사 Gmail로 직접 발송 (구글 시트 안 씀)
      uploads: !!process.env.BLOB_READ_WRITE_TOKEN, // true = 큰 첨부(1개 50MB) 저장소 연결
      bot_check: powEnabled(), // 작업증명(자동 스크립트 차단) 켜짐
      shared_limits: hasSharedStore(), // 전역 요청 한도(Upstash) 사용
      ai_daily_cap: AI_DAILY_CAP != null, // 하루 AI 호출 총량 상한 켜짐 (숫자는 공개하지 않는다)
      usage_dashboard: !!process.env.DASHBOARD_KEY, // /admin/usage 비밀번호 설정됨
      catalog: CATALOG_COUNT,
    },
    { headers: { 'cache-control': 'no-store' } }
  );
}
