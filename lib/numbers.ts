// 숫자 표기 정규화 — 18개 언어 고객의 숫자 습관을 하나로 맞춘다. (서버·클라이언트 공용, 의존성 없음)

/** 수량 단위 — 18개 언어의 '개/pcs/Stk./шт./件…' */
export const QTY_UNITS =
  '(?:개|자루|本|支|把|個|个|件|EA|PCS?|pieces?|Stk\\.?|Stück|pzas?|piezas?|pçs?|peças?|pi[èe]ces?|pz|pezzi|шт\\.?|adet|buah|pcs|cái|chiếc|ชิ้น|قطعة|قطع|नग|szt\\.?)';

/** 수량 토큰 — "500 pcs", "1000개" */
export const QTY_RE = new RegExp(`(\\d{1,6})\\s*${QTY_UNITS}(?![a-z])`, 'i');
/** 수량 단어가 숫자 앞에 오는 표기 — "qty 25", "Quantity: 300", "수량 50", "Menge 100" */
export const QTY_LABEL_RE =
  /(?:\bq(?:uanti)?ty\b|\bq'ty\b|수량|数量|數量|個数|\bMenge\b|\bAnzahl\b|\bcantidad\b|\bquantit[ée]\b|\bquantidade\b|количеств\S*|кол-во|الكمية|मात्रा|\bjumlah\b|số lượng|จำนวน|\bmiktar\b|\bquantità\b|\bilość\b)\s*[:=]?\s*(\d{1,6})/i;

const ARABIC = '٠١٢٣٤٥٦٧٨٩';
const PERSIAN = '۰۱۲۳۴۵۶۷۸۹';
const THOUSANDS_BEFORE_UNIT = new RegExp(`(?<![\\w.,])(\\d{1,3})((?:[.,\\u00a0\\u202f ]\\d{3})+)(?=\\s*${QTY_UNITS})`, 'giu');

/**
 * 숫자 표기 정규화 (2026-10-28 5관점 점검에서 발견 — 정규화 전엔 "25x2,5"가 25×2.0, "1.000 Stk."가 수량 0으로 읽혔다).
 *  - 전각 문자 → 반각 (NFKC): "Ｐ２２" → "P22"
 *  - 아랍·페르시아 숫자 → 아스키: "١٠٠ قطعة" → "100 قطعة"
 *  - 천 단위 구분자(점 · 쉼표 · 공백)는 «수량 단위 앞에서만» 지운다: "1.000 Stk." · "2,500 pzas" · "1 000 шт" → 1000 · 2500 · 1000
 *    단위가 없으면 그대로 둔다 — "ID 1.739 in"(inch 소수)이 1739로 바뀌지 않게.
 *  - 소수점 쉼표: "25x2,5" · "ID 21,7" → 25x2.5 · ID 21.7 (쉼표 뒤 1~2자리)
 */
export function normalizeNumbers(tx: string): string {
  return tx
    .normalize('NFKC')
    .replace(/[٠-٩]/g, ch => String(ARABIC.indexOf(ch)))
    .replace(/[۰-۹]/g, ch => String(PERSIAN.indexOf(ch)))
    .replace(THOUSANDS_BEFORE_UNIT, (_m, head: string, groups: string) => head + groups.replace(/[.,   ]/g, ''))
    .replace(/(\d),(\d{1,2})(?!\d)/g, '$1.$2');
}
