// 문의서(견적 목록) — 고객이 대화·규격 페이지에서 모은 품목 줄. (2026-11-28 대표 결정: «문의창 하나 + 문의서 표»)
//
// · 줄마다 상태: quote(견적 요청) / question(질문만 — 견적에서 빠짐) / check(표준에 없음 — 엔지니어 확인)
// · 재질·수량은 비워도 된다 — 담당자가 메일로 묻는다. 비어 있는 값을 NBR·1개로 채우지 않는다.
// · 브라우저(localStorage)에 저장 — 페이지·메뉴·언어를 옮겨도, 창을 닫았다 와도 남는다. 접수에 성공하면 비운다.
// · AI(/api/ask)는 줄을 직접 고치지 않고 «작업(LineOp)»만 돌려준다 — 화면이 applyOps로 반영한다.
// 이 파일은 서버·브라우저 공용이다 (카탈로그를 불러오지 않는다).

import type { Material } from './catalog/types';

export type LineStatus = 'quote' | 'question' | 'check';

export interface LineData {
  /** 카탈로그 key — 표준 규격일 때만 */
  key?: string;
  /** 화면 이름 (AS568-214 · JIS P22 · 41.5 × 2.8) */
  label: string;
  /** 표준 이름 (AS568 · JIS B 2401 …) */
  std?: string;
  idmm?: number;
  wmm?: number;
  mat: Material | null;
  qty: number | null;
  status: LineStatus;
}

export interface InqLine extends LineData {
  id: string;
  /** 견적에 포함 */
  on: boolean;
}

/** AI·서버가 돌려주는 문의서 작업. ref = 요청 때 보낸 문의서의 줄 번호(1부터) */
export type LineOp =
  | { op: 'add'; line: LineData }
  | { op: 'set'; ref: number; mat?: Material | null; qty?: number | null; status?: LineStatus }
  | { op: 'remove'; ref: number };

/** 대화 말풍선 아래에 «이번 답변이 바꾼 줄»을 보여주기 위한 기록 */
export interface Touched {
  id: string;
  kind: 'added' | 'updated' | 'removed';
  label: string;
}

/** /api/ask에 보내는 문의서 요약 (AI가 줄 번호로 고칠 수 있게) */
export interface SheetBrief {
  label: string;
  key?: string;
  mat: Material | null;
  qty: number | null;
  status: LineStatus;
  on: boolean;
}

export const MAX_LINES = 200;
export const MAX_QTY = 10_000_000;

export const brief = (l: InqLine): SheetBrief => ({ label: l.label, key: l.key, mat: l.mat, qty: l.qty, status: l.status, on: l.on });

let seq = 0;
const newId = () => `l${Date.now().toString(36)}${(seq++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const sameItem = (a: LineData, b: LineData) =>
  a.key && b.key ? a.key === b.key : !a.key && !b.key && a.label.replace(/\s+/g, '').toLowerCase() === b.label.replace(/\s+/g, '').toLowerCase();

/**
 * 작업을 문의서에 반영한다. sentIds = 요청 때 보낸 문의서의 줄 id 순서 (ref → id).
 * 같은 규격을 다시 담으면 새 줄을 만들지 않고 빈 값만 채운다 (견적 요청은 질문보다 우선).
 */
export function applyOps(sheet: InqLine[], ops: LineOp[], sentIds: string[] = sheet.map(l => l.id)): { sheet: InqLine[]; touched: Touched[] } {
  let next = sheet.slice();
  const touched: Touched[] = [];
  const touch = (t: Touched) => {
    const i = touched.findIndex(x => x.id === t.id);
    if (i < 0) touched.push(t);
    else if (t.kind === 'removed') touched[i] = t;
  };
  for (const op of ops) {
    if (op.op === 'add') {
      const d = op.line;
      // 같은 형번이라도 재질이 다르면 다른 품목이다 (2026-11-29 리허설: «백업링도 PTFE로» → 기존 P22 HNBR 줄이 PTFE로 덮였다)
      const i = next.findIndex(l => sameItem(l, d) && !(d.mat && l.mat && d.mat !== l.mat));
      if (i >= 0) {
        const cur = next[i];
        // 질문만 하던 품목을 견적으로 다시 담으면 견적 요청으로 올린다. 엔지니어 확인 줄은 그대로 둔다.
        const promote = d.status === 'quote' && cur.status === 'question';
        const upd: InqLine = {
          ...cur,
          mat: d.mat ?? cur.mat,
          qty: d.qty ?? cur.qty,
          status: promote ? 'quote' : cur.status,
          on: d.status === 'question' ? cur.on : true,
        };
        next[i] = upd;
        touch({ id: cur.id, kind: 'updated', label: cur.label });
      } else if (next.length < MAX_LINES) {
        const line: InqLine = { ...d, id: newId(), on: d.status !== 'question' };
        next.push(line);
        touch({ id: line.id, kind: 'added', label: line.label });
      }
    } else {
      const id = sentIds[op.ref - 1];
      const i = id ? next.findIndex(l => l.id === id) : -1;
      if (i < 0) continue;
      const cur = next[i];
      if (op.op === 'remove') {
        next = next.filter((_, j) => j !== i);
        touch({ id: cur.id, kind: 'removed', label: cur.label });
      } else {
        const status = op.status ?? cur.status;
        next[i] = {
          ...cur,
          ...(op.mat !== undefined ? { mat: op.mat } : {}),
          ...(op.qty !== undefined ? { qty: op.qty } : {}),
          status,
          on: op.status ? op.status !== 'question' : cur.on,
        };
        touch({ id: cur.id, kind: 'updated', label: cur.label });
      }
    }
  }
  return { sheet: next, touched };
}

/** 고객이 직접 고친 값 — 체크를 켜면 «질문만» 줄도 견적 요청이 된다 */
export function editLine(sheet: InqLine[], id: string, patch: Partial<Pick<InqLine, 'mat' | 'qty' | 'on'>>): InqLine[] {
  return sheet.map(l => {
    if (l.id !== id) return l;
    const n = { ...l, ...patch };
    if (patch.on === true && l.status === 'question') n.status = 'quote';
    return n;
  });
}

export const counts = (sheet: InqLine[]) => ({
  quote: sheet.filter(l => l.on && l.status === 'quote').length,
  check: sheet.filter(l => l.on && l.status === 'check').length,
  question: sheet.filter(l => !l.on).length,
  on: sheet.filter(l => l.on).length,
});
