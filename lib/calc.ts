// 기술 계산 — AI 도구(calc_cutting)와 로컬 폴백이 공유한다.
//
// AI는 숫자를 암산하지 않고 반드시 이 함수의 결과만 인용한다 (접지).
// 절삭 조건은 초경·코팅 공구의 «시작 권장값»(일반 지침)이다. 설비 강성·고정 상태·돌출 길이·절삭유에 따라
// 달라지므로 시가공 후 조정한다는 전제를 항상 붙인다. 최종 조건은 담당자가 시험 절삭 후 제안한다.

import type { Family, Material } from './catalog/types';

// ───────────────────────── 절삭 조건 ─────────────────────────

/**
 * 시작 권장값 — Vc(m/min) [최소, 권장, 최대], 이송 계수 k:
 *   드릴·리머: f(mm/rev) = k × D
 *   엔드밀:    fz(mm/날) = k × D
 */
export const CUT_TABLE: Record<Family, Record<Material, { vc: [number, number, number]; k: number }>> = {
  D: {
    P: { vc: [60, 80, 100], k: 0.025 },
    M: { vc: [40, 50, 65], k: 0.015 },
    K: { vc: [70, 90, 110], k: 0.03 },
    N: { vc: [150, 200, 300], k: 0.03 },
    S: { vc: [20, 30, 40], k: 0.01 },
    H: { vc: [30, 40, 50], k: 0.01 },
  },
  E: {
    P: { vc: [100, 120, 160], k: 0.005 },
    M: { vc: [60, 80, 100], k: 0.004 },
    K: { vc: [100, 130, 170], k: 0.005 },
    N: { vc: [300, 400, 600], k: 0.008 },
    S: { vc: [30, 40, 60], k: 0.003 },
    H: { vc: [50, 70, 100], k: 0.003 },
  },
  R: {
    P: { vc: [20, 30, 40], k: 0.02 },
    M: { vc: [10, 15, 20], k: 0.02 },
    K: { vc: [30, 40, 50], k: 0.03 },
    N: { vc: [40, 60, 90], k: 0.03 },
    S: { vc: [6, 10, 14], k: 0.015 },
    H: { vc: [6, 10, 14], k: 0.01 },
  },
  // 탭 — 이송은 피치(1회전 = 1피치)가 원칙. k는 피치 대용 시작값(≈ 호칭경 × 0.12)
  T: {
    P: { vc: [8, 12, 18], k: 0.12 },
    M: { vc: [5, 8, 12], k: 0.12 },
    K: { vc: [10, 15, 20], k: 0.12 },
    N: { vc: [15, 25, 40], k: 0.12 },
    S: { vc: [3, 5, 8], k: 0.12 },
    H: { vc: [3, 5, 8], k: 0.12 },
  },
};

export const GROUP_LABEL: Record<Material, string> = {
  P: '강 (탄소강·합금강)', M: '스테인리스', K: '주철', N: '비철 (알루미늄·동)', S: '내열합금·티타늄', H: '고경도강',
};

export interface CutResult {
  tool: Family;
  group: Material;
  d_mm: number;
  flutes: number;
  /** 깊이 배수 (드릴) — 10D 이상은 감속 적용 */
  xd: number;
  vc_m_min: number;
  vc_range: [number, number];
  /** 회전수 (rpm) */
  rpm: number;
  /** 드릴·리머: 회전당 이송 (mm/rev) / 엔드밀: 날당 이송 (mm/날) */
  feed_per_rev_mm?: number;
  feed_per_tooth_mm?: number;
  /** 테이블 이송 (mm/min) */
  feed_mm_min: number;
  basis: string;
  notes: string[];
}

export function cuttingConditions(tool: Family, group: Material, d_mm: number, flutes = tool === 'E' ? 4 : 2, xd = 3): CutResult {
  const row = CUT_TABLE[tool]?.[group] ?? CUT_TABLE.D.P;
  const deep = tool === 'D' && xd >= 10;
  const vc = row.vc[1] * (deep ? 0.85 : 1);
  const rpm = (1000 * vc) / (Math.PI * d_mm);
  const notes: string[] = [];
  let feed_mm_min: number;
  const out: Partial<CutResult> = {};
  if (tool === 'E') {
    const fz = row.k * d_mm;
    out.feed_per_tooth_mm = round(fz, 3);
    feed_mm_min = fz * flutes * rpm;
    notes.push('측면 가공: 절입 깊이 ap ≤ 1.5×D, 폭 ae ≤ 0.3×D / 홈 가공: ap ≤ 0.5×D.');
  } else {
    const f = row.k * d_mm * (deep ? 0.8 : 1);
    out.feed_per_rev_mm = round(f, 3);
    feed_mm_min = f * rpm;
    if (tool === 'D') notes.push('구멍 진입 시 센터(스팟) 드릴 선가공 권장. 관통 직전 이송 50% 감속.');
    if (deep) notes.push('10D 이상 심공: 파일럿 구멍(2D) 선가공 후 저속 진입, 내부 급유(MQL·고압) 필수 — 속도·이송 15~20% 감속 적용됨.');
    if (tool === 'R') notes.push('리머 가공 여유(직경 기준) 0.1~0.3mm. 너무 적으면 미끄러지고 너무 많으면 치수 불량.');
  }
  notes.push('시작 권장값(일반 지침) — 설비 강성·돌출 길이·절삭유에 따라 시가공 후 ±20% 조정. 최종 조건은 담당자가 시험 절삭 후 제안.');
  return {
    tool, group, d_mm, flutes, xd,
    vc_m_min: round(vc, 0),
    vc_range: [row.vc[0], row.vc[2]],
    rpm: Math.round(rpm / 10) * 10,
    ...out,
    feed_mm_min: Math.round(feed_mm_min),
    basis: '초경·코팅 공구 일반 시작 조건 (ISO 513 피삭재 그룹 기준)',
    notes,
  } as CutResult;
}

/** 공구 종류 식별 — 고객 문장에서 드릴/엔드밀/리머 */
export function detectTool(text: string): Family | null {
  if (/엔드밀|앤드밀|end\s?mill|エンドミル|立铣刀|立銑刀|铣刀|Schaftfräser|fresa|fraise|фрез/i.test(text)) return 'E';
  if (/리머|reamer|リーマ|铰刀|鉸刀|Reibahle|escariador|alésoir|развертк/i.test(text)) return 'R';
  if (/드릴|drill|ドリル|钻头|鑽頭|Bohrer|broca|foret|сверл/i.test(text)) return 'D';
  if (/탭|\btaps?\b|タップ|丝锥|絲攻|Gewindebohrer|macho|taraud|метчик/i.test(text)) return 'T';
  return null;
}

/** 깊이 배수 식별 — '5D', '깊이 50' + 직경 */
export function detectXd(text: string): number | null {
  const m = text.toUpperCase().match(/(?<![\d.])(3|5|8|10|12|15|20|25|30|40|50)\s?[X×]?\s?D\b/);
  return m ? parseInt(m[1], 10) : null;
}

// ───────────────────────── 중량 (PI·포장용) ─────────────────────────

/** 초경(텅스텐 카바이드) 대표 비중 g/cm³ */
export const CARBIDE_DENSITY = 14.5;

export interface WeightResult {
  d_mm: number;
  l_mm: number;
  each_g: number;
  qty: number;
  total_g: number;
}

/** 원통 근사 중량 — 홈이 파인 만큼 85%로 보정 (참고치) */
export function toolWeight(d_mm: number, l_mm: number, qty = 1): WeightResult {
  const v_cm3 = (Math.PI * (d_mm / 2) ** 2 * l_mm) / 1000;
  const each = v_cm3 * CARBIDE_DENSITY * 0.85;
  const n = Math.max(1, Math.floor(qty));
  return { d_mm, l_mm, each_g: round(each, 1), qty: n, total_g: round(each * n, 1) };
}

function round(n: number, d: number): number {
  const p = 10 ** d;
  return Math.round(n * p) / p;
}
