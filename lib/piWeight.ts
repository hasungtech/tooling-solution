// PI 자동 무게 (서버 전용) — 견적 품목 설명에서 규격·재질을 읽어 순중량을 계산한다. (2026-11-29 대표 결정: 고객용 무게 계산기 대신 PI에 자동 기재)
//
// · 규격: 형번(AS568-214 · P22 · 25x2.65 …)은 카탈로그 치수, 형번이 없으면 «내경 × 두께» 치수 그대로
// · 재질: 설명에 적힌 재질(NBR·FKM·…·FFKM). 재질을 못 읽으면 무게를 비운다 — 비중을 짐작하지 않는다
// · 계산: lib/calc oringWeight (토러스 부피 × 재질 대표 비중). 포장 포함 총중량(Gross)은 포장 후 확정 — 계산하지 않는다

import { NOT_ORING } from './piPrefill';
import { oringWeight } from './calc';
import { detDims, detMat, findSpec } from './triage';

export interface ItemWeight {
  /** 1개 순중량 (g) */
  each_g: number;
  /** 품목 합계 순중량 (kg) */
  total_kg: number;
}

/** 품목 하나의 순중량 — 규격이나 재질을 못 읽으면 null */
export function itemWeight(desc: string, qty: number): ItemWeight | null {
  // 백업링·와셔 등은 오링 무게로 계산하지 않는다 — 담당자가 순중량을 넣는다 (2026-11-29 리허설)
  if (NOT_ORING.test(desc)) return null;
  const mat = detMat(desc);
  if (!mat || !(qty > 0)) return null;
  const s = findSpec(desc);
  const d = s ? { id: s.id, w: s.w } : detDims(desc);
  if (!d) return null;
  const w = oringWeight(d.id, d.w, mat, 1);
  return { each_g: w.each_g, total_kg: (w.each_g * Math.floor(qty)) / 1000 };
}

/** 운임·수수료처럼 물건이 아닌 줄 — 무게·수량 합계와 포장 명세서에서 뺀다 (2026-11-29 리허설: 운임 1줄이 «무게 미확인»·수량 2,001) */
export const isCharge = (desc: string): boolean =>
  /\b(freight|shipping|courier|postage|delivery (?:fee|charge)|handling|bank (?:fee|charge)|insurance|surcharge|DHL|FedEx|UPS|EMS|TNT)\b|운송비|운임|배송비|택배|보험료|수수료|运费|運賃|送料|Fracht|frete|flete|fret\b/i.test(desc);

/** 견적 전체 — 품목별 무게와 합계, 무게를 못 구한 품목 수 (운임 줄은 세지 않는다) */
export function quoteWeight(items: { desc: string; qty: number }[]): { lines: (ItemWeight | null)[]; total_kg: number; unknown: number } {
  const lines = items.map(it => (isCharge(it.desc) ? null : itemWeight(it.desc, it.qty)));
  return {
    lines,
    total_kg: lines.reduce((a, l) => a + (l?.total_kg ?? 0), 0),
    unknown: lines.filter((l, i) => !l && !isCharge(items[i].desc)).length,
  };
}

/** kg 표기 — 1 kg 미만은 소수 셋째 자리, 그 이상은 둘째 자리 */
export const kg = (v: number) => (v < 1 ? v.toFixed(3) : v.toFixed(2));
