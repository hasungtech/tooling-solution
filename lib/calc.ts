// 기술 계산 — AI 도구(calc_weight · design_groove)와 로컬 폴백이 공유한다.
//
// AI는 숫자를 암산하지 않고 반드시 이 함수의 결과만 인용한다 (접지).
// 홈 설계 규칙은 ISO 3601-2 · JIS B 2406 · AS568(Parker 설계 핸드북) 계열이 공유하는
// 일반 설계 지침이다 — 표준마다 표의 숫자는 조금씩 다르지만 압축률·충전율 원리는 같으므로
// 어떤 표준의 단면이든 같은 규칙으로 권장값을 낸다. 최종 설계 확정은 도면을 받은 담당자가 한다.

import type { Material } from './catalog/types';

// ───────────────────────── 중량 ─────────────────────────

/** 재질별 대표 비중 (g/cm³) — 컴파운드에 따라 ±0.1 범위에서 달라진다 */
export const DENSITY: Record<Material, number> = {
  NBR: 1.25, FKM: 1.85, VMQ: 1.2, EPDM: 1.15, HNBR: 1.25, FVMQ: 1.4, PTFE: 2.17, FFKM: 2.0,
};

export interface WeightResult {
  id_mm: number;
  w_mm: number;
  material: Material;
  density_g_cm3: number;
  volume_cm3: number;
  /** 1개 중량 (g) */
  each_g: number;
  qty: number;
  /** 수량 합계 (g) */
  total_g: number;
}

/** 토러스 부피 V = 2π² · R · r²  (R = 중심선 반지름 = (ID + W)/2, r = W/2) */
export function oringWeight(id_mm: number, w_mm: number, material: Material = 'NBR', qty = 1): WeightResult {
  const R = (id_mm + w_mm) / 2;
  const r = w_mm / 2;
  const volume_mm3 = 2 * Math.PI * Math.PI * R * r * r;
  const volume_cm3 = volume_mm3 / 1000;
  const density = DENSITY[material] ?? DENSITY.NBR;
  const each = volume_cm3 * density;
  const n = Math.max(1, Math.floor(qty));
  return {
    id_mm, w_mm, material,
    density_g_cm3: density,
    volume_cm3: round(volume_cm3, 3),
    each_g: round(each, 2),
    qty: n,
    total_g: round(each * n, 1),
  };
}

// ───────────────────────── 홈(그루브) 설계 ─────────────────────────

export type GrooveApp = 'static_radial' | 'face' | 'dynamic';

export const GROOVE_RULES: Record<GrooveApp, { label: string; squeeze: [number, number, number]; fill: number }> = {
  // 압축률 [최소, 권장, 최대] (%), 충전율 권장 (%)
  static_radial: { label: '고정용(반경 방향 · 피스톤/실린더 홈)', squeeze: [15, 20, 25], fill: 75 },
  face: { label: '고정용(축 방향 · 플랜지/면 실)', squeeze: [20, 25, 30], fill: 75 },
  dynamic: { label: '운동용(왕복)', squeeze: [10, 14, 17], fill: 72 },
};

export interface GrooveResult {
  w_mm: number;
  application: GrooveApp;
  application_label: string;
  /** 권장 압축률 (%) 와 허용 범위 */
  squeeze_pct: number;
  squeeze_range_pct: [number, number];
  /** 홈 깊이 (mm) — 권장 압축률 기준, 범위는 허용 압축률 기준 */
  depth_mm: number;
  depth_range_mm: [number, number];
  /** 홈 폭 (mm) — 충전율 기준 */
  width_mm: number;
  fill_pct: number;
  /** 피스톤 홈 바닥 지름 (mm) — id_mm이 주어진 반경 방향 고정용/운동용만 (내경 늘림 2% 기준) */
  groove_dia_mm?: number;
  stretch_pct?: number;
  basis: string;
  notes: string[];
}

export function grooveDesign(w_mm: number, application: GrooveApp = 'static_radial', id_mm?: number): GrooveResult {
  const rule = GROOVE_RULES[application] ?? GROOVE_RULES.static_radial;
  const [sMin, sRec, sMax] = rule.squeeze;
  const area = Math.PI * (w_mm / 2) ** 2;
  const depth = w_mm * (1 - sRec / 100);
  const depthMin = w_mm * (1 - sMax / 100); // 압축률 최대 → 깊이 최소
  const depthMax = w_mm * (1 - sMin / 100);
  const width = area / (depth * (rule.fill / 100));

  const out: GrooveResult = {
    w_mm,
    application,
    application_label: rule.label,
    squeeze_pct: sRec,
    squeeze_range_pct: [sMin, sMax],
    depth_mm: round(depth, 2),
    depth_range_mm: [round(depthMin, 2), round(depthMax, 2)],
    width_mm: round(width, 1),
    fill_pct: rule.fill,
    basis: 'ISO 3601-2 · JIS B 2406 · AS568 계열 공통 설계 규칙 (압축률·충전율 기준, 일반 지침)',
    notes: [
      '충전율 60~85% 범위 유지 — 열팽창·매체 팽윤 여유. 팽윤이 큰 매체는 홈 폭을 넓힌다.',
      '홈 모서리 R 0.1~0.3, 홈 면 조도 Ra 1.6 이하(운동용 0.8 이하).',
      '고압(≥7 MPa)·큰 틈새는 백업링 추가 또는 고경도(90A) 컴파운드 검토.',
      '최종 설계 확정은 도면을 첨부해 담당자 검토를 받는다.',
    ],
  };

  if (id_mm != null && application !== 'face') {
    const stretch = 2; // 내경 늘림 권장 1~5%, 대표값 2%
    out.stretch_pct = stretch;
    out.groove_dia_mm = round(id_mm * (1 + stretch / 100), 2);
    out.notes.unshift(`피스톤 홈 바닥 지름은 오링 내경보다 약 ${stretch}% 크게(내경 늘림 1~5%). 5%를 넘으면 단면이 줄어 압축률이 부족해진다.`);
  }
  return out;
}

/** 홈 설계 용도 식별 — 고객 문장에서 운동/면/고정을 구분한다 */
export function detectGrooveApp(text: string): GrooveApp {
  if (/운동|왕복|피스톤\s*운동|dynamic|reciprocat|往復|往复|運動|动密封|動密封|dynamisch|dinámic|dynamique|dinâmic|подвижн|динамич|متحرك|ترددي|डायनेमिक|dinamis|động|เคลื่อนที่|dinamik|dinamic|dynamiczn/i.test(text)) return 'dynamic';
  if (/면\s*실|플랜지|축\s*방향|face|axial|flange|フランジ|法兰|法蘭|端面|Flansch|brida|bride|flens|торцев|фланц|محوري|فلنجة|फ्लैंज|flensa|mặt bích|mặt đầu|หน้าแปลน|flanş|alın|flangia|assial|kołnierz|czołow/i.test(text)) return 'face';
  return 'static_radial';
}

function round(n: number, d: number): number {
  const p = 10 ** d;
  return Math.round(n * p) / p;
}
