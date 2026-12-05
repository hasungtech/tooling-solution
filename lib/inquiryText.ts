// 고객 문장에서 품목 줄 뽑기 (서버 전용) — AI가 문의서에 담지 않고 넘어간 경우의 안전망.
//
// 문장을 쉼표·세미콜론·줄바꿈·«and/및/和»로 나눠 조각마다 품번(카탈로그) 또는 «직경(+깊이)»을 찾는다.
// 피삭재·수량은 그 조각에 적힌 것만. 수량이 있으면 견적 줄, 없으면 «질문만» 줄 (고객이 체크해 견적으로 올릴 수 있다).
import { byKey } from './catalog/search';
import type { LineData, LineOp, SheetBrief } from './inquiry';
import { customLine, recLine } from './inquiryServer';
import { QTY_LABEL_RE, QTY_RE, normalizeNumbers } from './numbers';
import { detDims, detMat, findSpec, nearestByDims } from './triage';

/** 경도 표기(«HRC 60»)를 수량 앞에서 떼어 낸다 */
const HARDNESS = /\bHRC\s*\d{2}\b/gi;
const SPLIT = /[;\n]|,(?!\d)|\s(?:und|and|y|et|e|и|및|그리고|和|及|與|と)\s/i;

export function textLines(text: string): LineData[] {
  const out: LineData[] = [];
  const seen = new Set<string>();
  for (const raw of text.slice(0, 4000).split(SPLIT)) {
    const chunk = raw.trim();
    if (!chunk) continue;
    const n = normalizeNumbers(chunk.replace(HARDNESS, ' '));
    const qm = n.match(QTY_RE) ?? n.match(QTY_LABEL_RE);
    const qty = qm ? parseInt(qm[1], 10) : null;
    const mat = detMat(chunk);
    const status = qty ? 'quote' as const : 'question' as const;
    let line: LineData | null = null;
    // 품번이 먼저 — 품번 안의 직경(«TSD-G-5D-08.5»)을 따로 치수로 읽지 않는다
    const s = findSpec(chunk);
    const rec = s?.key ? byKey(s.key) : undefined;
    if (rec) line = recLine(rec, mat, qty, status);
    else {
      const d = detDims(chunk);
      if (d) {
        const hit = nearestByDims(d, chunk);
        const r2 = hit?.key ? byKey(hit.key) : undefined;
        line = r2 ? recLine(r2, mat, qty, status) : { ...customLine(d.id, d.w, mat, qty), ...(qty ? {} : { status: 'question' as const }) };
      }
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
