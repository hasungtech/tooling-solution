// 규칙 기반 문의 분류(트리아지) — 서버 전용. (2026-10-28: 브라우저에서 서버로 이관 — 규격표가 번들에 실리지 않는다)
//
// 쓰이는 곳: /api/ask 가 API 키가 없거나 Claude 호출이 실패했을 때의 폴백, 그리고 평가 스크립트(scripts/eval.ts).
// 1차 경로는 Claude API + 도구 접지(app/api/ask). 형번 해석은 AI 도구와 같은 lib/catalog/search.findPartKey를 쓴다.
//
// 가격·납기·재고는 여기에 없다 — 규격을 확정하면 카드의 「견적 요청」으로 담당자가 회신한다.

import type { Dict, Lang } from './i18n';
// 에스컬레이션 초안(draft)은 담당자용 — 고객 언어와 무관하게 항상 한국어 (AI 경로의 esc.draft 규칙과 동일)
import { ko } from './locales/ko';
import { failureText } from './catalog/failure-i18n';
import { FAILURE_MODES } from './catalog/materials';
import { byKey, crossReference, detectMedia, findPartKey, nearestByDims as nearestRecord, search } from './catalog/search';
import type { SpecRecord } from './catalog/types';
import { cuttingConditions, detectTool, detectXd } from './calc';
import { normalizeNumbers, QTY_LABEL_RE, QTY_RE } from './numbers';
import { specName, type Material, type Resp, type Spec } from './specs';
import { recLine } from './inquiryServer';
import type { LineOp } from './inquiry';

const GROUP_I18N: Record<string, Record<Material, string>> = {
  ko: { P: '강(탄소강·합금강)', M: '스테인리스', K: '주철', N: '비철(알루미늄·동)', S: '내열합금·티타늄', H: '고경도강' },
  ja: { P: '鋼（炭素鋼・合金鋼）', M: 'ステンレス', K: '鋳鉄', N: '非鉄（アルミ・銅）', S: '耐熱合金・チタン', H: '高硬度鋼' },
  zh: { P: '钢（碳钢·合金钢）', M: '不锈钢', K: '铸铁', N: '有色金属（铝·铜）', S: '耐热合金·钛', H: '高硬度钢' },
  en: { P: 'steel (carbon · alloy)', M: 'stainless steel', K: 'cast iron', N: 'non-ferrous (aluminium · copper)', S: 'heat-resistant alloy · titanium', H: 'hardened steel' },
};
/** 피삭재 그룹 이름 — 고객 언어로 (미번역 언어는 영어) */
export const groupLabel = (g: Material, lang: string) => `ISO ${g} ${(GROUP_I18N[lang] ?? GROUP_I18N.en)[g]}`;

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
  return /\bTS[DERT]-?[A-Z]|[⌀ØΦφ]\s?\d|\bD\s?\d{1,2}(?:\.\d)?\b/i.test(normalizeNumbers(tx));
}

/** 피삭재 ISO 그룹 식별 — 강종명(SUS304·SCM440·A6061…)을 먼저 보고, 없으면 "ISO M"·"M그룹" 같은 그룹 표기를 본다 */
export function detMat(tx: string): Material | null {
  const g = detectMedia(tx);
  if (g) return g.best[0] as Material;
  const m = normalizeNumbers(tx).match(/(?:ISO\s*|\b)([PMKNSH])\s*(?:그룹|group|グループ|组|組|材)/i) ?? tx.match(/\bISO\s*([PMKNSH])\b/i);
  return m ? (m[1].toUpperCase() as Material) : null;
}

export function detQty(tx: string): number {
  const t = normalizeNumbers(tx);
  const m = t.match(QTY_RE) ?? t.match(QTY_LABEL_RE);
  const n = m ? parseInt(m[1], 10) : 1;
  return n >= 1 ? n : 1;
}

export interface Dims {
  /** 공구 직경 D (mm) */
  id: number;
  /** 필요 가공 깊이 (mm) — 모르면 0 */
  w: number;
}

/**
 * 치수 해석 — "⌀8.5 깊이 40", "φ10", "D8.5", "직경 8.5", "8.5파이", "Ø6 x 30 deep".
 * 수량 토큰을 먼저 지우고, 직경 0.5~32 mm 범위만 받는다.
 */
export function detDims(tx: string): Dims | null {
  const t = normalizeNumbers(tx).replace(new RegExp(QTY_RE.source, 'gi'), ' ');
  const m = t.match(/(?:[⌀ØΦφ]|\bD|직경|지름|외경|dia(?:meter)?\.?|径|直径)\s*[:=]?\s*(\d{1,2}(?:\.\d{1,2})?)(?![\d.])/i)
    ?? t.match(/(\d{1,2}(?:\.\d{1,2})?)\s*(?:파이|mm\s*(?:드릴|엔드밀|리머|drill|end\s?mill|reamer))/i);
  if (!m) return null;
  const id = parseFloat(m[1]);
  if (!(id >= 0.5 && id <= 32)) return null;
  return { id, w: detW(t) ?? 0 };
}

/** 필요 가공 깊이 — '깊이 40', 'depth 40', '40 deep', '深さ40', '深40' */
export function detW(tx: string): number | null {
  const t = normalizeNumbers(tx);
  const m = t.match(/(?:깊이|depth|深さ|深|Tiefe|profundidad)\s*[:=]?\s*(\d{1,3}(?:\.\d+)?)/i) ?? t.match(/(\d{1,3}(?:\.\d+)?)\s*mm?\s*(?:deep|깊이)/i);
  if (!m) return null;
  const w = parseFloat(m[1]);
  return w > 0 && w <= 700 ? w : null;
}

/**
 * 치수 → 카탈로그 품번. 공구 종류·깊이 배수·내부 급유는 문장에서 읽어 search()에 넘긴다.
 * 드릴은 필요 깊이를 덮는 가장 짧은 유효장, 엔드밀·리머는 같은 직경 첫 품번.
 */
export function nearestByDims(d: Dims, raw = ''): Spec | null {
  const fam = detectTool(raw) ?? 'D';
  const tool = fam === 'D' ? 'drill' : fam === 'E' ? 'endmill' : fam === 'T' ? 'tap' : 'reamer';
  // 드릴 깊이 배수 — 적혀 있으면 그것, 없으면 «깊이 ÷ 직경»으로 3·5·8·12·15·20·25·30D 중 덮는 가장 짧은 것
  const ratio = d.w && d.id ? d.w / d.id : 0;
  const flatReq = /평저|플랫|flat\s*bottom|180\s*°?|フラット|平底/i.test(raw);
  // 마이크로 드릴은 5·10·20D, 평저 드릴은 2·3D만
  const steps = d.id < 3 ? [3, 5, 8, 10, 15, 20, 30] : flatReq ? [2, 3] : [3, 5, 8, 12, 15, 20, 25, 30];
  const xd = detectXd(raw) ?? (fam === 'D' && ratio ? steps.find(x => ratio <= x) : undefined);
  const mat = detMat(raw);
  const deepX = (xd ?? 0) >= 15;
  const coolant = fam === 'D' && (mat === 'M' || mat === 'S' || (xd ?? 0) >= 8 || /오일홀|내부\s*급유|coolant|through|オイルホール|内冷/i.test(raw)) ? true : undefined;
  // 드릴 시리즈 — 깊이 우선(15D↑ 심공), 다음 피삭재 전용(3·5D만), 그 외 범용. ⌀3 미만은 마이크로, 평저 요청은 평저
  const shallow = !xd || xd <= 5;
  const standard = fam !== 'D' ? undefined
    : d.id < 3 ? 'TSD-MC'
    : flatReq ? 'TSD-FB'
    : deepX ? 'TSD-DH'
    : shallow && mat === 'M' ? 'TSD-SU'
    : shallow && mat === 'S' ? 'TSD-NT'
    : shallow && mat === 'H' ? 'TSD-HD'
    : shallow && mat === 'N' ? 'TSD-AL'
    : 'TSD-G';
  const q = { id_mm: d.id, tool, xd, w_mm: fam === 'D' ? undefined : d.w || undefined };
  let r: SpecRecord | undefined = search({ ...q, coolant, standard }).exact[0];
  if (!r) r = search({ ...q, standard }).exact[0];
  if (!r && fam === 'D') r = search({ ...q, coolant, standard: 'TSD-G' }).exact[0];
  if (!r) r = search(q).exact[0];
  if (!r && !raw) r = nearestRecord(d.id) ?? undefined;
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

/** 절삭 조건 질문 — 회전수·이송·절삭속도 */
const CUT_HINT = /절삭\s*조건|가공\s*조건|회전수|이송|절삭\s*속도|rpm|\bS\s*값|\bF\s*값|feeds?\s*(?:and|&)\s*speeds?|cutting\s*(?:data|speed|condition)|spindle|feed\s*rate|\bVc\b|切削条件|回転数|送り|切削速度|转速|进给|切削参数|轉速|進給|Schnittdaten|Drehzahl|Vorschub|velocidad de corte|avance|vitesse de coupe/i;
/** 고장·불량 증상 — 공구 손상과 가공 품질 */
const TOOL_PROBLEM = /부러|파손|깨지|깨져|빨리\s*닳|마모|치핑|이빨|떨림|채터|진동|칩.*(?:막|엉|감)|버\b|거스러미|면\s*조도|면이\s*거칠|구멍.*(?:커|크게|틀어)|진원|붙어|녹아\s*붙|열|break|broke|snap|chip(?:ping)?|chatter|vibrat|burr|rough|oversize|built[- ]?up|折れ|欠け|びびり|バリ|断|崩刃|振动|毛刺/i;
const TERMS_HINT = /결제|계좌|세금계산서|인보이스|배송|운송|택배|반품|교환|환불|EXW|incoterm|payment|invoice|shipping|freight|return|refund|支払|配送|返品|付款|运费|发货|退货|付款|運費|退貨|Zahlung|Versand|Lieferung|Rückgabe|Umtausch|pago|envío|devoluci|paiement|livraison|retour|pagamento|entrega|devolução|frete|оплат|доставк|возврат|دفع|شحن|إرجاع|भुगतान|शिपिंग|रिटर्न|pembayaran|pengiriman|pengembalian|thanh toán|vận chuyển|giao hàng|trả lại|ชำระ|จัดส่ง|คืน|ödeme|kargo|nakliye|iade|spedizione|reso|płatno|wysyłk|zwrot/i;
const XREF_HINT = /대체|다른\s*시리즈|비슷한|환산|대응\s*규격|호환|alternative|equivalent|cross[- ]?ref|相当|対応規格|对应|换算|對應|換算|entspricht|Entsprechung|equivalencia|équivalent|equivalente|аналог|соответств|مكافئ|समकक्ष|setara|tương đương|เทียบเท่า|eşdeğer|karşılığı|odpowiednik/i;

/** 문의에 수량이 적혀 있는지 (detQty는 없으면 1을 돌려주므로 따로 본다) */
export const hasQty = (raw: string): boolean => {
  const t = normalizeNumbers(raw);
  return QTY_RE.test(t) || QTY_LABEL_RE.test(t);
};

/** 내열합금·고경도강 — 공구 형상·조건이 설비·경도에 따라 갈리므로 피삭재·수량이 있어도 가공 조건을 먼저 묻는다 */
const ENV_MATS: Material[] = ['S', 'H'];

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
  const tx = `«${name}» (${t.dimId} ⌀${s.id} · ${t.dimW} ${s.w} mm) ${a.found}\n${a.need} ${need.join(' · ')}`;
  const ch = !mat ? [`${name} SCM440 10${t.pcs}`, `${name} SUS304 10${t.pcs}`]
    : !qtyGiven ? [`${name} ISO ${mat} 10${t.pcs}`, `${name} ISO ${mat} 50${t.pcs}`]
      : [];
  const rec = s.key ? byKey(s.key) : undefined;
  const lines: LineOp[] = rec ? [{ op: 'add', line: recLine(rec, mat, qtyGiven ? qty : null, 'quote') }] : [];
  return { kind: 'advice', adv: { tx, ch }, line: tx, ...(lines.length ? { lines } : {}) };
}

/** 가공 조건이 문의에 이미 있는지 — 설비·절삭유·경도·회전수 언급 */
const ENV_HINT = /머시닝|MCT|선반|복합기|절삭유|수용성|유성|MQL|에어|건식|습식|BT\s?\d\d|HSK|machining center|lathe|coolant|emulsion|dry|wet|rpm|マシニング|切削油|加工中心|冷却液/i;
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
      const hit = nearestByDims(d, raw);
      if (hit) return { resp: askMissing(hit, mat, hasQty(raw), hasEnv(raw), t, qty) ?? specResp(hit, mat, qty, t, t.srcMeas(d.id, d.w), 0.95), pendingPhoto: false };
      return { resp: { kind: 'esc', why: t.rMeas(d.id, d.w), draft: ko.dMeas(d.id, d.w) }, pendingPhoto: false };
    }
  }

  // ── 거래 조건 (결제·인도 조건·반품) — 형번이 없는 일반 질문만 ──
  if (!s && TERMS_HINT.test(raw)) return { resp: { kind: 'advice', adv: t.advTerms } };

  // ── 고장 진단: 증상 → 유형 → 원인 → 대책 ──
  if (PROBLEM_HINT.test(raw) || TOOL_PROBLEM.test(raw)) {
    const mode = FAILURE_MODES.find(f => f.pattern.test(raw));
    if (mode && !(s && !TOOL_PROBLEM.test(raw) && !/왜|why|原因|なぜ/i.test(raw))) {
      const k = failureText(mode, t.lang as Lang);
      return { resp: { kind: 'advice', adv: t.failAdvice(k.name, k.cause, k.fix) } };
    }
  }

  // ── 절삭 조건 (회전수·이송) ──
  if (CUT_HINT.test(raw)) {
    const rec = s?.key ? byKey(s.key) : undefined;
    const fam = rec?.family ?? detectTool(raw);
    const d = rec?.id_mm ?? detDims(raw)?.id;
    if (fam && d && mat) {
      const r = cuttingConditions(fam, mat, d, rec?.flutes ?? (fam === 'E' ? 4 : 2), rec?.xd || detectXd(raw) || 3);
      return { resp: { kind: 'advice', adv: t.cutAdvice(s ? specName(s) : null, r, groupLabel(mat, t.lang)) } };
    }
    return { resp: { kind: 'advice', adv: t.advCutAsk } };
  }

  // ── 표준 간 규격 환산 ──
  if (s && XREF_HINT.test(raw)) {
    const rec = byKey(specName(s));
    const refs = rec ? crossReference(rec).map(r => `${r.key} (⌀${r.id_mm} · L1 ${r.w_mm})`) : [];
    return { resp: { kind: 'advice', adv: t.xrefAdvice(specName(s), refs) } };
  }

  // ── 규격 확정 (수량 제한 없음 — 가격·납기는 견적 요청 후 담당자 회신) ──
  if (s) return { resp: askMissing(s, mat, hasQty(raw), hasEnv(raw), t, qty) ?? specResp(s, mat, qty, t, null, 0.98) };
  const d2 = detDims(raw);
  if (d2) {
    const hit = nearestByDims(d2, raw);
    if (hit) return { resp: askMissing(hit, mat, hasQty(raw), hasEnv(raw), t, qty) ?? specResp(hit, mat, qty, t, t.srcInput(d2.id, d2.w), 0.9) };
    // 비표준 치수도 재질·수량이 빠졌으면 먼저 묻는다 (대표 결정 2026-11-03) — 다 채워지면 담당자 연결
    const need = [!mat ? t.askInfo.mat : '', !hasQty(raw) ? t.askInfo.qty : ''].filter(Boolean);
    if (need.length) {
      const tx = `${t.dimId} ⌀${d2.id} mm — ${t.rInput}\n${t.askInfo.need} ${need.join(' · ')}`;
      return { resp: { kind: 'advice', adv: { tx, ch: [] }, line: tx } };
    }
    return { resp: { kind: 'esc', why: t.rInput, draft: ko.dInput(d2.id, d2.w) } };
  }

  // ── 피삭재·가공 형태별 상담 ──
  if ((detectXd(raw) ?? 0) >= 10 || /깊은\s*구멍|심공|deep[- ]?hole|深穴|深孔/i.test(raw)) return { resp: { kind: 'advice', adv: t.advDeep } };
  if (mat === 'M') return { resp: { kind: 'advice', adv: t.advSus } };
  if (mat === 'N') return { resp: { kind: 'advice', adv: t.advAlu } };
  if (mat === 'H') return { resp: { kind: 'advice', adv: t.advHard } };
  if (mat === 'S') return { resp: { kind: 'advice', adv: t.advHrsa } };
  // 카탈로그에 없는 형번 — 규격(사이즈)을 모르는 상태이므로 먼저 실측 사이즈를 묻는다 (대표 결정 2026-11-03: 규격이 없으면 질문)
  if (looksSpec(raw)) {
    const need = [`${t.dimId} (mm)`, !mat ? t.askInfo.mat : '', !hasQty(raw) ? t.askInfo.qty : ''].filter(Boolean);
    const tx = `${t.rSpec}\n${t.askInfo.need} ${need.join(' · ')}`;
    return { resp: { kind: 'advice', adv: { tx, ch: [] }, line: tx } };
  }
  return { resp: { kind: 'advice', adv: t.advDef } };
}
