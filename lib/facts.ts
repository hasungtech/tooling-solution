// 회사 사실표 (Tooling Solution, 2026-12-05 Tooling Solution에서 분기) — 화면·푸터·AI 프롬프트가 전부 여기서 읽는다. (단일 출처)
//
// 규칙: 회사 숫자·약속·연락처는 이 파일에만 쓴다. 다른 파일에 하드코딩하지 않는다.
// 비어 있는 값('')은 대표 확정 전 — 화면에는 자리(플레이스홀더)만 표시된다.
//
// 결정 기록 (2026-10-27 인터뷰):
//  - 가격·납기·재고는 AI가 답하지 않는다. 담당자가 견적 요청을 받아 직접 회신한다.
//  - 회신 시간은 숫자로 약속하지 않고 "최대한 빠르게 연락드리겠습니다"로만 안내한다. 샘플은 문의 시 담당자가 안내한다.
//  - 8종 재질 전부 자체 생산. 별도 브랜드명(FLUVION 등)은 쓰지 않는다.
//
// 결정 기록 (2026-10-28 인터뷰):
//  - 결제: 국내 = 세금계산서 + 계좌이체 / 수출 = 인보이스 + 해외 송금(T/T)
//  - 인도 조건: EXW(공장 인도) 기본, 고객이 원하면 FOB·CIF·DAP 등 다른 조건도 견적 (2026-11-29), 운송은 담당자가 견적
//  - 반품: 불량·오배송 수령 7일 내 무상 교환 / 단순 변심은 미개봉 표준 규격만(왕복 배송비 고객 부담)
//    / 주문 제작한 비표준·특수 재질은 반품 불가
//  - oringsolution.com → www.oringsolution.ai 영구 이동 (next.config.mjs)
//
// 결정 기록 (2026-10-28 점검 후):
//  - 결제는 인보이스 + 송금으로 고정. PayPal 등 소액 결제는 대표 검토 중 (결과 나오면 반영).
//  - 담당자 회신 언어: 고객 언어 그대로. 단, 태국어·아랍어·힌디어는 영어로 회신 (해당 언어 ticketSla 문구).
//  - 금형 보유 정보는 공개하지 않는다 (전 세계 표준 규격 금형 보유 — 카탈로그는 표준표 전체를 덮는다,
//    lib/catalog/data.ts. 보유 규격 수는 카탈로그에서 센다: CATALOG_COUNT).
//  - 카카오워크 알림 폐지 → 접수는 구글 시트 + 메일 (lib/notify.ts, docs/운영_설정_안내.md ①).
//  - 공장 사실 확인·원어민 교정·법률 자문은 대표 재량으로 운영 중 진행 (체크리스트에서 오픈 게이트 제외).

interface Facts {
  brand: string;
  parent: string;
  moq: number;
  materialCount: number;
  email: string;
  bizStart: number;
  bizEnd: number;
  /** 기본 인도 조건 (Incoterms) — 운송은 요청 시 담당자가 견적 */
  incoterm: string;
  /** 불량·오배송 무상 교환 기한 (수령 후 일수) */
  defectDays: number;
}

export const FACTS: Facts = {
  /** 서비스명 */
  brand: 'Tooling Solution',
  /** 운영 회사 — 푸터 한 문장 "Tooling Solution은 {parent}의 초경 절삭공구 채널입니다" */
  parent: 'Grit Corporation',
  /** 최소 주문 수량 */
  moq: 1,
  /** 피삭재 ISO 그룹 수 (P · M · K · N · S · H) */
  materialCount: 6,
  // 대표 전화는 운영하지 않는다 (2026-12-06 대표 결정: 연락은 메일·웹만)
  /** 대표 이메일 — 미정이면 '' */
  email: 'info@toolingsolution.ai', // 2026-12-05 대표 확정
  /** 영업시간 (KST) */
  bizStart: 9,
  bizEnd: 18,
  incoterm: 'EXW',
  defectDays: 7,
};

/** 연락처가 확정됐는지 — 화면이 실값과 플레이스홀더를 구분하는 데 쓴다 */
export const hasContact = (): boolean => FACTS.email.length > 0;
