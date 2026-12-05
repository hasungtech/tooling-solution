// 규격 카탈로그 스키마 — 모든 레코드는 출처(source)와 검증 상태(verified)를 갖는다.
//
// 데이터 정책 (data/catalog/README.md 참고):
//  - verified: true  → 표준 원표의 정의값 또는 사내 확정 데이터. AI가 즉답에 사용한다.
//  - verified: false → 제조사 계열(S 계열 등) 같은 참고치. AI는 "주문 전 재확인" 근거를
//    고객 언어로 붙여서만 안내하고, 단독으로 확정 견적을 내지 않는다.
//  - 단가·재고·납기는 사이트 어디에도 두지 않는다. 담당자가 견적 요청을 받아 직접 회신한다.

export type Standard = 'JIS B2401' | 'KS B 2805' | 'AS568' | 'ISO 3601' | 'S series' | 'Metric';
/** P·G·V = JIS B 2401, S = S 계열, AS = AS568, M = 미터(ISO 3601-1 · 상용 치수) */
export type Family = 'P' | 'G' | 'V' | 'S' | 'AS' | 'M';
export type Material = 'NBR' | 'FKM' | 'VMQ' | 'EPDM' | 'HNBR' | 'FVMQ' | 'PTFE' | 'FFKM';

export const ALL_MATERIALS: Material[] = ['NBR', 'FKM', 'VMQ', 'EPDM', 'HNBR', 'FVMQ', 'PTFE', 'FFKM'];

export interface SpecRecord {
  /** 조회 키 — 'P22' | 'AS568-214' | '25×2.5' */
  key: string;
  std: Standard;
  family: Family;
  /** 형번 표기 (family 제외) — 'P22' → 'P22', 'AS568-214' → '214' */
  no: string;
  /** 내경 ID (mm) */
  id_mm: number;
  /** 두께 W (mm) */
  w_mm: number;
  /** 데이터 출처 */
  source: string;
  /** 표준 원표 정의값·사내 확정 여부 — false면 주문 전 재확인이 필요한 참고치 */
  verified: boolean;
  note?: string;
}

export interface MediaGuide {
  /** 매체 식별 키 */
  media: string;
  /** 다국어 매칭 패턴 */
  pattern: RegExp;
  /** 권장 재질 (우선순위순) */
  best: Material[];
  /** 사용 불가/비권장 재질 */
  avoid: Material[];
  /** 안내 문구 (한국어 — 모델이 고객 언어로 번역) */
  note: string;
}

export interface MaterialInfo {
  code: Material;
  /** 사용 온도 범위 */
  temp: string;
  /** 특성 요약 */
  trait: string;
}

export interface FailureMode {
  name: string;
  /** 영어판 — 한국어 외 언어의 로컬 폴백 안내용 (AI 경로는 고객 언어로 번역한다) */
  en: { name: string; cause: string; fix: string };
  /** 증상 식별 패턴 (다국어) — 로컬 폴백 진단에 사용 */
  pattern: RegExp;
  symptom: string;
  cause: string;
  fix: string;
}
