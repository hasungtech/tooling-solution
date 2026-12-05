// 답변 정책 2차 검사 · 로그 개인정보 마스킹 — 서버·평가 스크립트 공용 (의존성 없음).
//
// AI는 시스템 프롬프트로 "가격·납기 숫자를 말하지 않는다"를 지키지만, 지시는 확률적이다.
// 서버가 답변 문장을 한 번 더 보고, 통화 기호가 붙은 금액이나 납기 기간이 나오면 문장을 정책 문구로 바꾼다.

const CURRENCY = '(?:US\\$|R\\$|\\$|€|£|¥|₩|₹|₽|฿|₫|₺|zł|CHF|USD|EUR|GBP|JPY|CNY|RMB|KRW|INR|RUB|BRL|IDR|VND|THB|TRY|PLN)';
const PRICE_RE = new RegExp(
  `${CURRENCY}\\s?\\d|\\d[\\d,.]*\\s?(?:${CURRENCY}|원(?!\\s*(?:계|공중합|소|칙|인))|円|元|руб|рубл|ريال|درهم|रुपये|rupiah|đồng|บาท|lira|złot)`,
  'i'
);
const LEAD_WORD =
  /납기|리드\s*타임|출고까지|lead[\s-]?time|delivery\s+time|ships?\s+(?:in|within)|dispatch(?:ed)?\s+(?:in|within)|納期|交期|货期|貨期|Lieferzeit|liefer\w*\s+in|plazo de entrega|délai de livraison|prazo de entrega|срок\w*\s+поставк|مدة التسليم|डिलीवरी\s+समय|waktu\s+pengiriman|thời gian giao|ระยะเวลาจัดส่ง|teslim süresi|tempi di consegna|czas dostawy/i;
const DURATION =
  /\d+\s*(?:~|-|–|to)?\s*\d*\s*(?:business\s+|working\s+)?(?:days?|weeks?|months?|일|주|개월|日|週|天|周|個月|个月|Tage?n?|Wochen?|días?|semanas?|jours?|semaines?|dias?|дн\w*|недел\w*|يوم|أيام|أسابيع|दिन|सप्ताह|hari|minggu|ngày|tuần|วัน|สัปดาห์|gün|hafta|giorni|settimane|dni|tygodni\w*)/i;

/** 반품·교환 기한("수령 7일 내 교환")은 납기가 아니다 — 같은 구간에 이 말이 있으면 납기로 보지 않는다 */
const RETURN_WORD = /교환|반품|불량|수령|환불|return|replace|defect|receipt|refund|返品|交換|退货|退貨|换货|Rückgabe|Umtausch|devoluci|retour|devolu|возврат|إرجاع|रिटर्न|pengembalian|đổi trả|คืน|iade|reso|zwrot/i;

/** 정책 위반 사유 (가격 / 납기) — 없으면 null */
export function policyViolation(text: string | undefined | null): 'price' | 'lead_time' | null {
  if (!text) return null;
  if (PRICE_RE.test(text)) return 'price';
  // 납기 단어 뒤 40자 안에 기간이 오면 위반 ("Lieferzeit ca. 10 Tage" · "납기는 7일" · "lead time is 2-3 weeks")
  for (const m of text.matchAll(new RegExp(LEAD_WORD.source, 'gi'))) {
    const window = text.slice(m.index!, m.index! + m[0].length + 40);
    if (DURATION.test(window) && !RETURN_WORD.test(window)) return 'lead_time';
  }
  return null;
}

/** 로그용 개인정보 마스킹 — 이메일·전화·URL을 지운다 (개인정보 고지: "식별자를 제거한 뒤 개선에 이용") */
export function maskPII(text: string): string {
  return text
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, '[email]')
    .replace(/(?:https?:\/\/|www\.)\S+/gi, '[url]')
    .replace(/\+?\d[\d\s().-]{7,}\d/g, m => (m.replace(/\D/g, '').length >= 9 ? '[phone]' : m));
}
