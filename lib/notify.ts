// 담당자 전달 채널 — 구글 시트 + 메일 (서버 전용).
//
// 2026-10-28 결정: 카카오워크 알림 폐지(수출 전용). TICKET_WEBHOOK_URL에 구글 Apps Script 웹 앱 주소를 넣으면
// 그 스크립트가 ① 접수를 시트에 한 줄로 영구 기록하고 ② 담당자(여러 명 가능)에게 메일을 보낸다.
// 스크립트 원본·설정 순서: docs/apps-script/Code.gs · docs/운영_설정_안내.md ①
//
// 보안(2026-11-01 점검):
//  - 웹 앱 주소는 "모든 사용자" 공개라 주소만 알면 누구나 쓸 수 있다 → TICKET_WEBHOOK_SECRET을 필수로 하고
//    스크립트도 같은 값이 없으면 거절한다. 비밀값이 없으면 접수 채널을 "미설정"으로 본다.
//  - 시트로 가는 값은 sheetSafe로 수식 주입을 막는다 (lib/sheetSafe.ts).
//
// 문의 로그(평가 플라이휠)는 INQUIRY_LOG_URL로 보낸다. 없으면 TICKET_WEBHOOK_URL이 Apps Script일 때만 같은 곳으로 보낸다.

import { sheetSafe } from './sheetSafe';

const TIMEOUT_MS = 8000;

async function post(url: string, body: unknown): Promise<boolean> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    // Apps Script 웹 앱은 302로 결과 주소를 돌려준다 — fetch가 따라가 최종 200을 받는다
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctrl.signal,
      redirect: 'follow',
    });
    clearTimeout(timer);
    if (!res.ok) return false;
    // Apps Script는 {ok:false}로 실패를 알린다 (비밀값 불일치 등)
    const ct = res.headers.get('content-type') || '';
    if (ct.includes('json')) {
      const data = (await res.json().catch(() => null)) as { ok?: boolean } | null;
      if (data && data.ok === false) return false;
    }
    return true;
  } catch (err) {
    console.error('[notify] post failed', err instanceof Error ? err.message : 'error');
    return false;
  }
}

const secret = (): string => process.env.TICKET_WEBHOOK_SECRET || '';

/** 접수 채널 — 주소와 비밀값이 모두 있어야 설정된 것으로 본다 */
export const ticketChannel = (): string | null =>
  process.env.TICKET_WEBHOOK_URL && secret() ? process.env.TICKET_WEBHOOK_URL : null;

/** 접수 전달 — 1회 재시도. true = 담당자 채널(시트·메일)에 실제로 도착 */
export interface TicketAttachment { name: string; mime: string; b64: string }

export async function deliverTicket(text: string, ticket: Record<string, unknown>, attachments: TicketAttachment[] = []): Promise<boolean> {
  const url = ticketChannel();
  if (!url) return false;
  // attachments: 알림 메일에 파일로 붙인다 (docs/apps-script/Code.gs 2026-11-27 판 이상 필요 — 예전 판은 무시하고 메일만 보낸다)
  const body = { type: 'ticket', secret: secret(), text, ticket: sheetSafe(ticket), attachments };
  if (await post(url, body)) return true;
  await new Promise(r => setTimeout(r, 600));
  return post(url, body);
}

function inquiryChannel(): string | null {
  if (process.env.INQUIRY_LOG_URL) return process.env.INQUIRY_LOG_URL;
  const hook = ticketChannel();
  return hook && hook.includes('script.google.com') ? hook : null;
}

/** 문의 로그 전송 (실패해도 무시 — 응답을 막지 않는다). 개인정보는 호출부에서 마스킹한다 */
export async function logInquiryRemote(inquiry: Record<string, unknown>): Promise<void> {
  const url = inquiryChannel();
  if (!url) return;
  await post(url, { type: 'inquiry', secret: secret() || undefined, inquiry: sheetSafe(inquiry) });
}
