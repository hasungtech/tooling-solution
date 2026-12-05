// 첨부 파일 공통 규칙 — 업로드 창 · 업로드 허가(/api/upload) · 견적 접수(/api/ticket)가 같은 값을 쓴다.

/** 파일 1개 최대 (도면 PDF·DWG 고려) */
export const UPLOAD_MAX_BYTES = 50 * 1048576;
/** 한 번에 올릴 수 있는 개수 */
export const UPLOAD_MAX_FILES = 10;
/** 한 문의(대화 전체)에서 담당자에게 넘기는 최대 개수 */
export const TICKET_MAX_FILES = 20;
/** 메일에 «첨부 파일»로 직접 붙이는 합계 한도 — 넘으면 내려받기 링크만 (Gmail 한 통 25MB 제한) */
export const MAIL_ATTACH_MAX_BYTES = 18 * 1048576;

/** 확장자 → 형식 */
export const UPLOAD_TYPES: Record<string, string> = {
  pdf: 'application/pdf',
  dxf: 'application/dxf',
  dwg: 'application/acad',
  step: 'application/step',
  stp: 'application/step',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  heic: 'image/heic',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  xls: 'application/vnd.ms-excel',
  csv: 'text/csv',
  zip: 'application/zip',
};

export const extOf = (name: string): string => (name.toLowerCase().split('.').pop() ?? '');

/** 저장소 주소가 우리 Blob의 inquiries/ 아래인지 (접수 때 다른 주소를 끼워 넣지 못하게) */
export function isOurBlobUrl(u: string): boolean {
  try {
    const url = new URL(u);
    return url.protocol === 'https:' && /\.blob\.vercel-storage\.com$/.test(url.hostname) && url.pathname.startsWith('/inquiries/');
  } catch {
    return false;
  }
}
