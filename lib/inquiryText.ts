// 고객 문장에서 품목 줄 뽑기 (서버 전용) — AI가 문의서에 담지 않고 넘어간 경우의 안전망 (2026-11-29 실측: 41.5×2.8이 섞인
// 3품목 견적 요청에 AI가 «엔지니어 확인» 답만 하고 문의서는 비워 둠 → 접수에 품목이 빠짐)
//
// 문장을 쉼표·세미콜론·줄바꿈·«und/and/y/et/e/및/和»로 나눠 조각마다 형번(카탈로그) 또는 «내경 × 두께»를 찾는다.
// 재질·수량은 그 조각에 적힌 것만. 수량이 있으면 견적 줄, 없으면 «질문만» 줄 (고객이 체크해 견적으로 올릴 수 있다).
import { byKey, search } from './catalog/search';
import type { LineData, LineOp, SheetBrief } from './inquiry';
import { customLine, recLine } from './inquiryServer';
import { QTY_LABEL_RE, QTY_RE, normalizeNumbers } from './numbers';
import { detDims, detMat, findSpec } from './triage';

const HARDWARE = /\b(groove|bore|gland|housing|shaft|rod|piston|cylinder bore|nut|Nut|Bohrung|rainure|ranura|gorge)\b|홈|보어|축경|溝|沟槽|槽深|канавк/i;
const HARDNESS = /\b(NBR|HNBR|FKM|FFKM|EPDM|VMQ|FVMQ|PTFE|Viton|silicone|Silikon|실리콘|Shore\s*A?)\s*-?\s*([5-9]\d)(?!\s*(?:pcs|pc\b|stk|st\.|ea\b|units?\b|pieces?|pz|unid|Stück|개|个|件|個|шт))(?:\s*(?:Shore\s*A?|A|°|shA))?\b/gi;
const SPLIT = /[;\n]|,(?!\d)|\s(?:und|and|y|et|e|и|및|그리고|和|及|與|と)\s/i;

export function textLines(text: string): LineData[] {
  const out: LineData[] = [];
  const seen = new Set<string>();
  for (const raw of text.slice(0, 4000).split(SPLIT)) {
    const chunk = raw.trim();
    if (!chunk) continue;
    // 홈·보어·축 치수는 오링 치수가 아니다 (2026-11-29 리허설: «30 mm bore, 2.4 mm deep groove» → «2 × 4» 줄)
    if (HARDWARE.test(chunk)) continue;
    // 경도(«FKM 70», «NBR 90», «Shore 70»)를 수량 앞에서 떼어 낸다 — «FKM 70 200개»가 7만 200개로 읽혔다
    const n = normalizeNumbers(chunk.replace(HARDNESS, '$1'));
    const qm = n.match(QTY_RE) ?? n.match(QTY_LABEL_RE);
    const qty = qm ? parseInt(qm[1], 10) : null;
    const mat = detMat(chunk);
    const status = qty ? 'quote' as const : 'question' as const;
    let line: LineData | null = null;
    // «내경 × 두께»가 적혀 있으면 그것이 먼저다 — «150 x 3»의 150을 AS568 대시 번호로 읽지 않는다
    const d = detDims(chunk);
    if (d && d.id > d.w) {
      const rec = search({ id_mm: d.id, w_mm: d.w }).exact[0];
      line = rec ? recLine(rec, mat, qty, status) : { ...customLine(d.id, d.w, mat, qty), ...(qty ? {} : { status: 'question' as const }) };
    } else if (!d) {
      const s = findSpec(chunk);
      const rec = s?.key ? byKey(s.key) : undefined;
      if (rec) line = recLine(rec, mat, qty, status);
    }
    if (!line) continue;
    const k = line.key ?? line.label;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(line);
  }
  return out.slice(0, 50);
}

/** AI 작업에 빠진 품목을 고객 문장에서 보충 — 이미 담긴 줄(이번 작업·현재 문의서)은 건너뛴다 */
export function fillMissing(ops: LineOp[], text: string, sheet: SheetBrief[]): LineOp[] {
  const have = new Set<string>();
  const sig = (l: { idmm?: number | null; wmm?: number | null }) => (l.idmm != null && l.wmm != null ? `${+l.idmm}x${+l.wmm}` : '');
  for (const o of ops) if (o.op === 'add') { have.add(o.line.key ?? o.line.label); if (sig(o.line)) have.add(sig(o.line)); }
  for (const l of sheet) { have.add(l.key ?? l.label); const k = sig(l as { idmm?: number; wmm?: number }); if (k) have.add(k); }
  // 같은 치수가 이미 있으면 이름이 달라도(«25×2.5 mm» · «25 × 2.5») 다시 담지 않는다
  const extra = textLines(text).filter(l => !have.has(l.key ?? l.label) && !(sig(l) && have.has(sig(l))));
  return extra.length ? [...ops, ...extra.map(line => ({ op: 'add' as const, line }))] : ops;
}
