// 공구 카탈로그 스키마 — 모든 레코드는 출처(source)와 검증 상태(verified)를 갖는다.
//
// Tooling Solution 스키마를 그대로 쓰되 의미를 공구로 바꿨다 (코드 전체가 같은 필드 이름을 쓰기 때문):
//   id_mm  → 공구 직경 D (mm)
//   w_mm   → 유효장 L1 (mm) — 드릴은 홈 길이, 엔드밀은 날장, 리머는 날 길이
//   l_mm   → 전장 L (mm)
//   d_mm   → 생크 직경 (mm)
//   Material → 피삭재 ISO 그룹 (P 강 · M 스테인리스 · K 주철 · N 비철 · S 내열합금 · H 고경도강)
//
// 데이터 정책:
//  - verified: false → 표준(DIN 6537 · DIN 6527) 기준 참고 치수. 생산 파트너 확정 도면이 들어오면 true로 바꾼다.
//    AI는 false 레코드를 안내할 때 "주문 전 치수 확인"을 붙인다.
//  - 단가·재고·납기는 사이트 어디에도 두지 않는다. 담당자가 견적 요청을 받아 직접 회신한다.

/** 시리즈 코드 — 'TSD-G' 등 (화면에는 시리즈 이름으로 표시) */
export type Standard = string;
/** D = 드릴 · E = 엔드밀 · R = 리머 · T = 탭 */
export type Family = 'D' | 'E' | 'R' | 'T';
/** 피삭재 ISO 513 그룹 */
export type Material = 'P' | 'M' | 'K' | 'N' | 'S' | 'H';

export const ALL_MATERIALS: Material[] = ['P', 'M', 'K', 'N', 'S', 'H'];

export interface SpecRecord {
  /** 조회 키 = 품번 — 'TSD-G-3D-08.5' */
  key: string;
  /** 시리즈 — 'TSD-G' */
  std: Standard;
  family: Family;
  /** 표시용 품번 */
  no: string;
  /** 공구 직경 D (mm) */
  id_mm: number;
  /** 유효장 L1 (mm) */
  w_mm: number;
  /** 전장 L (mm) */
  l_mm: number;
  /** 생크 직경 (mm) */
  d_mm: number;
  /** 날수 */
  flutes: number;
  /** 가공 깊이 배수 (드릴: 3·5·10·15·20 × D) — 엔드밀·리머는 0 */
  xd: number;
  /** 형상 — 드릴: 'point' · 엔드밀: 'square' | 'ball' | 'corner' · 리머: 'straight' | 'helical' */
  shape: string;
  /** 내부 급유(오일홀) */
  coolant: boolean;
  /** 데이터 출처 */
  source: string;
  /** 생산 파트너 확정 치수 여부 — false면 주문 전 확인이 필요한 참고치 */
  verified: boolean;
  note?: string;
}

/** 피삭재 가이드 — 고객 문장의 소재명을 ISO 그룹·추천 시리즈로 연결한다 (오링의 «매체 가이드» 자리) */
export interface MediaGuide {
  /** 피삭재 이름 */
  media: string;
  /** 다국어 매칭 패턴 (강종 기호 포함) */
  pattern: RegExp;
  /** ISO 그룹 (우선순위순 — 보통 1개) */
  best: Material[];
  /** 피해야 할 그룹 (없음) */
  avoid: Material[];
  /** 안내 문구 (한국어 — 모델이 고객 언어로 번역) */
  note: string;
}

export interface MaterialInfo {
  code: Material;
  /** 대표 강종·경도 */
  temp: string;
  /** 가공 특성 요약 */
  trait: string;
}

export interface FailureMode {
  name: string;
  /** 영어판 — 한국어 외 언어의 로컬 폴백 안내용 */
  en: { name: string; cause: string; fix: string };
  /** 증상 식별 패턴 (다국어) */
  pattern: RegExp;
  symptom: string;
  cause: string;
  fix: string;
}
