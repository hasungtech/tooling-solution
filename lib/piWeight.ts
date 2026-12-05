// PI 자동 무게 (서버 전용) — 견적 품목 설명에서 품번을 읽어 초경 공구 순중량을 계산한다.
//
// · 품번(TSD-G-5D-08.5 …)이면 카탈로그의 직경·전장, 품번이 없으면 무게를 비운다 — 담당자가 넣는다
// · 계산: lib/calc toolWeight (원기둥 근사 × 초경 비중 14.5). 포장 포함 총중량(Gross)은 포장 후 확정

import { toolWeight } from './calc';
import { byKey } from './catalog/search';
import { findSpec } from './triage';

export interface ItemWeight {
  /** 1개 순중량 (g) */
  each_g: number;
  /** 품목 합계 순중량 (kg) */
  total_kg: number;
}

/** 품목 하나의 순중량 — 규격이나 재질을 못 읽으면 null */
export function itemWeight(desc: string, qty: number): ItemWeight | null {
  if (!(qty > 0)) return null;
  const s = findSpec(desc);
  const rec = s?.key ? byKey(s.key) : undefined;
  if (!rec) return null;
  const w = toolWeight(rec.d_mm, rec.l_mm, 1);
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
