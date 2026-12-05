// 규칙 기반 문의 분류(트리아지) — 서버 전용. (2026-10-28: 브라우저에서 서버로 이관 — 규격표가 번들에 실리지 않는다)
//
// 쓰이는 곳: /api/ask 가 API 키가 없거나 Claude 호출이 실패했을 때의 폴백, 그리고 평가 스크립트(scripts/eval.ts).
// 1차 경로는 Claude API + 도구 접지(app/api/ask). 형번 해석은 AI 도구와 같은 lib/catalog/search.findPartKey를 쓴다.
//
// 가격·납기·재고는 여기에 없다 — 규격을 확정하면 카드의 「견적 요청」으로 담당자가 회신한다.

import type { Dict } from './i18n';
// 에스컬레이션 초안(draft)은 담당자용 — 고객 언어와 무관하게 항상 한국어 (AI 경로의 esc.draft 규칙과 동일)
import { ko } from './locales/ko';
import { failureText } from './catalog/failure-i18n';
import { FAILURE_MODES } from './catalog/materials';
import { byKey, crossReference, findPartKey, nearestByDims as nearestRecord } from './catalog/search';
import type { SpecRecord } from './catalog/types';
import { detectGrooveApp, grooveDesign, oringWeight } from './calc';
import { normalizeNumbers, QTY_LABEL_RE, QTY_RE } from './numbers';
import { specName, type Material, type Resp, type Spec } from './specs';
import { recLine } from './inquiryServer';
import type { LineOp } from './inquiry';

/** 카탈로그 레코드 → 응답 카드용 규격 뷰 */
export function toSpec(r: SpecRecord): Spec {
  return { l: r.family, no: r.no, id: r.id_mm, w: r.w_mm, std: r.std, key: r.key };
}

// ===== 텍스트 파싱 =====

export function findSpec(tx: string): Spec | null {
  const key = findPartKey(tx);
  const rec = key ? byKey(key) : undefined;
  return rec ? toSpec(rec) : null;
}

export function looksSpec(tx: string): boolean {
  return /(?<![A-Z0-9])[PGVS]\s?\d|AS\s*-?\s*568|(\d+\s*[x×]\s*[\d.]+)/i.test(normalizeNumbers(tx));
}

/** 재질 식별 — 타사 상표(바이톤·칼레즈 등)는 일반명으로 흡수한다. FFKM을 FKM보다 먼저 본다 */
export function detMat(tx: string): Material | null {
  if (/FFKM|과불소|칼레즈|KALREZ|퍼플루오로|perfluoro|パーフルオロ|全氟/i.test(tx)) return 'FFKM';
  if (/FVMQ|불소\s*실리콘|fluorosilicone|フッ素シリコン|氟硅/i.test(tx)) return 'FVMQ';
  if (/HNBR|수소화|hydrogenated|水素化|氢化/i.test(tx)) return 'HNBR';
  if (/PTFE|테프론|TEFLON|テフロン|特氟龙|聚四氟/i.test(tx)) return 'PTFE';
  if (/FKM|불소|바이톤|VITON|フッ素|氟/i.test(tx)) return 'FKM';
  if (/VMQ|실리콘|シリコン|硅胶|silicone/i.test(tx)) return 'VMQ';
  if (/EPDM|에틸렌|三元乙丙/i.test(tx)) return 'EPDM';
  if (/NBR|니트릴|ニトリル|丁腈|nitrile/i.test(tx)) return 'NBR';
  return null;
}

export function detQty(tx: string): number {
  const t = normalizeNumbers(tx);
  const m = t.match(QTY_RE) ?? t.match(QTY_LABEL_RE);
  const n = m ? parseInt(m[1], 10) : 1;
  return n >= 1 ? n : 1;
}

export interface Dims {
  id: number;
  w: number;
}

/**
 * 치수 해석 — "내경 21.7 두께 2.4"(선경·굵기도 같은 뜻), "21.7 x 2.4", "ID 1,044 CS 10"(V계열), BS 4518 호칭 "0195-30"(= 19.5 × 3.0).
 * 수량 토큰을 먼저 지우고, 그럴듯한 첫 쌍(내경 0.5~1100, 두께 0.5~12)을 고른다.
 */
export function detDims(tx: string): Dims | null {
  const t = normalizeNumbers(tx).replace(new RegExp(QTY_RE.source, 'gi'), ' ');
  const bs = t.match(/(?<![\d-])(\d{4})-(16|24|30|57|84)(?![\d-])/);
  if (bs) return { id: parseInt(bs[1], 10) / 10, w: parseInt(bs[2], 10) / 10 };
  for (const m of t.replace(/[x×*]/gi, ' ').matchAll(/(\d{1,4}(?:\.\d+)?)\D+?(\d{1,2}(?:\.\d+)?)(?![\d.])/g)) {
    const id = parseFloat(m[1]);
    const w = parseFloat(m[2]);
    if (id >= 0.5 && id <= 1100 && w >= 0.5 && w <= 12) return { id, w };
  }
  return null;
}

/** 두께(단면)만 단독으로 적은 경우 — '두께 2.4'·'선경 2.4', 'W 3.53', 'CS 2.62' */
export function detW(tx: string): number | null {
  const m = normalizeNumbers(tx).match(/(?:선경|두께|굵기|단면|線径|线径|\bW|\bCS)\s*[:=]?\s*(\d{1,2}(?:\.\d+)?)/i);
  if (!m) return null;
  const w = parseFloat(m[1]);
  return w >= 0.5 && w <= 12 ? w : null;
}

export function nearestByDims(d: Dims): Spec | null {
  const r = nearestRecord(d.id, d.w);
  return r ? toSpec(r) : null;
}

// ===== 트리아지 =====

export interface TextResult {
  resp: Resp;
  /** 사진 후속 측정값 대기 상태 변경 (null이면 변경 없음) */
  pendingPhoto?: boolean;
}

/** 문제·불량 서술인지 — 고장 진단 분기의 게이트 (형번 견적 문의를 진단으로 오인하지 않게) */
const PROBLEM_HINT =
  /원인|불량|고장|누설|새|샜|문제|왜|터졌|깨졌|부풀|팽윤|딱딱|경화|찢|마모|물집|균열|잔금|끈적|가루|변색|fail|leak|why|cause|problem|crack|swell|harden|故障|原因|漏れ|不良|泄漏|开裂|膨胀|膨脹|龜裂|woran|warum|undicht|Ursache|aufgequollen|gequollen|Riss|verhärtet|por qué|causa|fuga|hinch|grieta|endureci|pourquoi|fuite|gonfl|fissur|durci|causa|vazamento|inchou|trinca|endureceu|почему|причин|течь|разбух|трещин|затвердел|سبب|لماذا|تسرب|انتفخ|تشقق|تصلب|क्यों|कारण|लीक|फूल|दरार|सख्त|kenapa|penyebab|bocor|mengembang|retak|mengeras|tại sao|nguyên nhân|rò rỉ|trương nở|nứt|cứng|ทำไม|สาเหตุ|รั่ว|บวม|แตก|แข็ง|neden|sebep|kaçak|şişti|çatlak|sertleşti|perché|causa|perdita|gonfiat|crepa|indurit|dlaczego|przyczyn|wyciek|spęczni|pękni|stwardnia/i;

const GROOVE_HINT = /홈|그루브|groove|溝|沟槽|凹槽|Nut(?:maß|breite|tiefe|auslegung)?|rainure|gorge|ranura|alojamiento|canaleta|канавк|مجرى|ग्रूव|खांचा|alur|rãnh|ร่อง|kanal|sede|cava|rowek|rowk/i;
const WEIGHT_HINT = /중량|무게|weight|重量|重さ|多重|Gewicht|wiegt|peso|pesa|masse|pèse|вес|масс|وزن|वज़न|वजन|berat|khối lượng|nặng|น้ำหนัก|ağırlı|ciężar|masa|waga/i;
const TERMS_HINT = /결제|계좌|세금계산서|인보이스|배송|운송|택배|반품|교환|환불|EXW|incoterm|payment|invoice|shipping|freight|return|refund|支払|配送|返品|付款|运费|发货|退货|付款|運費|退貨|Zahlung|Versand|Lieferung|Rückgabe|Umtausch|pago|envío|devoluci|paiement|livraison|retour|pagamento|entrega|devolução|frete|оплат|доставк|возврат|دفع|شحن|إرجاع|भुगतान|शिपिंग|रिटर्न|pembayaran|pengiriman|pengembalian|thanh toán|vận chuyển|giao hàng|trả lại|ชำระ|จัดส่ง|คืน|ödeme|kargo|nakliye|iade|spedizione|reso|płatno|wysyłk|zwrot/i;
const XREF_HINT = /환산|대응\s*규격|몇\s*번|호환\s*규격|equivalent|cross[- ]?ref|相当|対応規格|对应|换算|對應|換算|entspricht|Entsprechung|equivalencia|équivalent|equivalente|аналог|соответств|مكافئ|समकक्ष|setara|tương đương|เทียบเท่า|eşdeğer|karşılığı|odpowiednik/i;

/** 문의에 수량이 적혀 있는지 (detQty는 없으면 1을 돌려주므로 따로 본다) */
export const hasQty = (raw: string): boolean => {
  const t = normalizeNumbers(raw);
  return QTY_RE.test(t) || QTY_LABEL_RE.test(t);
};

/** 등급·컴파운드가 사용 환경에 따라 갈리는 재질 — 재질·수량이 있어도 사용 환경을 먼저 묻는다 */
const ENV_MATS: Material[] = ['FFKM', 'FVMQ', 'PTFE'];

/**
 * 대표 결정(2026-11-03, 예외 없음): 규격 카드는 규격·재질·수량이 모두 확인됐을 때만.
 * 하나라도 빠졌거나(수량 1개여도) 특수 재질이라 사용 환경이 필요하면, 확인된 규격을 알려 주고 빠진 것을 묻는다.
 * AI 경로(route.ts validateAnswer)와 규칙 기반 응답이 같이 쓴다. 다 갖췄으면 null.
 */
/**
 * 규격은 확인됐는데 재질·수량(특수 재질이면 사용 환경)이 빠졌을 때 — 묻는 답변.
 * 문의서에는 그 규격을 빈 값 그대로 담는다 (2026-11-28: 비어 있어도 접수 가능, 담당자가 메일로 묻는다).
 */
export function askMissing(s: Spec, mat: Material | null, qtyGiven: boolean, envGiven: boolean, t: Dict, qty: number | null = null): Resp | null {
  const a = t.askInfo;
  const need: string[] = [];
  if (!mat) need.push(a.mat);
  if (!qtyGiven) need.push(a.qty);
  if (mat && ENV_MATS.includes(mat) && !envGiven) need.push(a.env);
  if (!need.length) return null;
  const name = specName(s);
  const tx = `«${name}» (${t.dimId} ${s.id} × ${t.dimW} ${s.w} mm) ${a.found}\n${a.need} ${need.join(' · ')}`;
  const ch = !mat ? [`${name} NBR 100${t.pcs}`, `${name} FKM 100${t.pcs}`]
    : !qtyGiven ? [`${name} ${mat} 100${t.pcs}`, `${name} ${mat} 1000${t.pcs}`]
      : [];
  const rec = s.key ? byKey(s.key) : undefined;
  const lines: LineOp[] = rec ? [{ op: 'add', line: recLine(rec, mat, qtyGiven ? qty : null, 'quote') }] : [];
  return { kind: 'advice', adv: { tx, ch }, line: tx, ...(lines.length ? { lines } : {}) };
}

/** 사용 환경이 문의에 이미 있는지 — 매체·온도·압력·공정 가스 언급 */
const ENV_HINT = /°C|℃|\d\s*도|\bbar\b|MPa|psi|torr|진공|플라즈마|가스|CF4|NF3|\bO2\b|Cl2|산성|알칼리|용제|연료|스팀|증기|vacuum|plasma|gas|acid|alkali|solvent|fuel|steam|temperature|pressure|温度|圧力|真空|プラズマ|ガス|温度|压力|等离子|气体|Temperatur|Druck|Vakuum|Plasma/i;
export const hasEnv = (raw: string): boolean => ENV_HINT.test(raw);

/** 표준표 참고치(제조사 계열 등)면 카드에 근거를 밝힌다 — AI 경로(route.ts)와 같은 규칙 */
function specResp(s: Spec, mat: Material | null, qty: number, t: Dict, src: string | null, conf: number): Resp {
  const unverified = byKey(specName(s))?.verified === false;
  return {
    kind: 'spec', s, mat, qty,
    conf: unverified ? Math.min(conf, 0.88) : conf,
    src: src ?? (unverified ? t.srcUnverified : null),
  };
}

export function analyzeText(raw: string, t: Dict, pendingPhoto: boolean): TextResult {
  const s = findSpec(raw);
  const mat = detMat(raw);
  const qty = detQty(raw);

  if (pendingPhoto) {
    const d = detDims(raw);
    if (d) {
      const hit = nearestByDims(d);
      if (hit) return { resp: askMissing(hit, mat, hasQty(raw), hasEnv(raw), t, qty) ?? specResp(hit, mat, qty, t, t.srcMeas(d.id, d.w), 0.95), pendingPhoto: false };
      return { resp: { kind: 'esc', why: t.rMeas(d.id, d.w), draft: ko.dMeas(d.id, d.w) }, pendingPhoto: false };
    }
  }

  // ── 거래 조건 (결제·인도 조건·반품) — 형번이 없는 일반 질문만 ──
  if (!s && TERMS_HINT.test(raw)) return { resp: { kind: 'advice', adv: t.advTerms } };

  // ── 고장 진단: 증상 → 유형 → 원인 → 대책 ──
  if (PROBLEM_HINT.test(raw)) {
    const mode = FAILURE_MODES.find(f => f.pattern.test(raw));
    if (mode) {
      const k = failureText(mode, t.lang);
      return { resp: { kind: 'advice', adv: t.failAdvice(k.name, k.cause, k.fix) } };
    }
  }

  // ── 홈(그루브) 설계 권장값 ──
  if (GROOVE_HINT.test(raw)) {
    const dims = s ? { id: s.id, w: s.w } : detDims(raw);
    const w = dims?.w ?? detW(raw);
    if (w) {
      const g = grooveDesign(w, detectGrooveApp(raw), dims?.id);
      return { resp: { kind: 'advice', adv: t.grooveAdvice(s ? specName(s) : null, g) } };
    }
    return { resp: { kind: 'advice', adv: t.advGrooveAsk } };
  }

  // ── 중량 ──
  if (WEIGHT_HINT.test(raw)) {
    const dims = s ? { id: s.id, w: s.w } : detDims(raw);
    if (dims) {
      const r = oringWeight(dims.id, dims.w, mat || 'NBR', qty);
      return { resp: { kind: 'advice', adv: t.weightAdvice(s ? specName(s) : null, r) } };
    }
    return { resp: { kind: 'advice', adv: t.advDimsAsk } };
  }

  // ── 표준 간 규격 환산 ──
  if (s && XREF_HINT.test(raw)) {
    const rec = byKey(specName(s));
    const refs = rec ? crossReference(rec).map(r => `${r.key} (${r.std} · ${r.id_mm}×${r.w_mm})`) : [];
    return { resp: { kind: 'advice', adv: t.xrefAdvice(specName(s), refs) } };
  }

  // ── 규격 확정 (수량 제한 없음 — 가격·납기는 견적 요청 후 담당자 회신) ──
  if (s) return { resp: askMissing(s, mat, hasQty(raw), hasEnv(raw), t, qty) ?? specResp(s, mat, qty, t, null, 0.98) };
  const d2 = detDims(raw);
  if (d2) {
    const hit = nearestByDims(d2);
    if (hit) return { resp: askMissing(hit, mat, hasQty(raw), hasEnv(raw), t, qty) ?? specResp(hit, mat, qty, t, t.srcInput(d2.id, d2.w), 0.9) };
    // 비표준 치수도 재질·수량이 빠졌으면 먼저 묻는다 (대표 결정 2026-11-03) — 다 채워지면 담당자 연결
    const need = [!mat ? t.askInfo.mat : '', !hasQty(raw) ? t.askInfo.qty : ''].filter(Boolean);
    if (need.length) {
      const tx = `${t.dimId} ${d2.id} × ${t.dimW} ${d2.w} mm — ${t.rInput}\n${t.askInfo.need} ${need.join(' · ')}`;
      return { resp: { kind: 'advice', adv: { tx, ch: [] }, line: tx } };
    }
    return { resp: { kind: 'esc', why: t.rInput, draft: ko.dInput(d2.id, d2.w) } };
  }

  // ── 재질 상담 ──
  if (/증기|스팀|온수|蒸気|スチーム|温水|蒸汽|热水|steam|hot water|Dampf|Heißwasser|vapor|agua caliente|vapeur|eau chaude|água quente|пар|горяч|بخار|ماء ساخن|भाप|स्टीम|uap|air panas|hơi|nước nóng|ไอน้ำ|น้ำร้อน|buhar|sıcak su|vapore|acqua calda|par[aą]|gorąc/i.test(raw)) return { resp: { kind: 'advice', adv: t.advSteam } };
  if (/반도체|플라즈마|챔버|진공|semiconductor|plasma|chamber|vacuum|半導体|半导体|半導體|真空|Halbleiter|Vakuum|semiconductor|vacío|semi-conducteur|vide|semicondutor|vácuo|полупроводник|вакуум|أشباه الموصلات|بلازما|فراغ|सेमीकंडक्टर|वैक्यूम|semikonduktor|vakum|bán dẫn|chân không|เซมิคอนดักเตอร์|สุญญากาศ|yarı iletken|vakum|semiconduttor|vuoto|półprzewodnik|próżni/i.test(raw)) return { resp: { kind: 'advice', adv: t.advSemi } };
  if (/기름|유압|작동유|오일|オイル|油圧|作動油|液压|液壓|hydraulic|oil|Öl|Hydraulik|aceite|hidráulic|huile|hydraulique|óleo|масл|гидравл|زيت|هيدروليك|तेल|हाइड्रोलिक|oli|minyak|hidrolik|dầu|thủy lực|น้ำมัน|ไฮดรอลิก|yağ|hidrolik|olio|idraulic|olej|hydraulicz/i.test(raw)) return { resp: { kind: 'advice', adv: t.advOil } };
  if (/고온|내열|高温|耐熱|耐热|high temp|heat|Hitze|hohe Temperatur|hitzebeständig|alta temperatura|calor|haute température|chaleur|высок\S* температур|жар|حرارة عالية|उच्च तापमान|गर्मी|suhu tinggi|panas|nhiệt độ cao|chịu nhiệt|อุณหภูมิสูง|ความร้อน|yüksek sıcaklık|ısı|alta temperatura|calore|wysok\S* temperatur|ciepł/i.test(raw)) return { resp: { kind: 'advice', adv: t.advHeat } };
  if (/식품|食品|food|Lebensmittel|aliment|comida|alimentíc|пищев|غذاء|غذائي|खाद्य|फ़ूड|pangan|makanan|thực phẩm|อาหาร|gıda|aliment|spożywcz/i.test(raw)) return { resp: { kind: 'advice', adv: t.advFood } };
  // 카탈로그에 없는 형번 — 규격(사이즈)을 모르는 상태이므로 먼저 실측 사이즈를 묻는다 (대표 결정 2026-11-03: 규격이 없으면 질문)
  if (looksSpec(raw)) {
    const need = [`${t.dimId} × ${t.dimW} (mm)`, !mat ? t.askInfo.mat : '', !hasQty(raw) ? t.askInfo.qty : ''].filter(Boolean);
    const tx = `${t.rSpec}\n${t.askInfo.need} ${need.join(' · ')}`;
    return { resp: { kind: 'advice', adv: { tx, ch: [] }, line: tx } };
  }
  return { resp: { kind: 'advice', adv: t.advDef } };
}
