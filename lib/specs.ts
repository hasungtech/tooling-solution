// 규격 표시 · 응답 타입 — 클라이언트와 서버가 공유한다. (카탈로그를 import하지 않는다 → 브라우저 번들에 규격표가 실리지 않음)
//
// 문의 분류(트리아지)는 서버 전용 lib/triage.ts — 1차 경로는 app/api/ask(Claude API + 도구 접지),
// API 키가 없거나 호출이 실패하면 같은 서버에서 규칙 기반 트리아지로 답한다 (2026-10-28 서버 이관).
//
// 가격·납기·재고는 여기에 없다 — 규격을 확정하면 카드의 「견적 요청」으로 담당자가 회신한다.

import { ALL_MATERIALS, type Family, type Material } from './catalog/types';
import type { LineOp } from './inquiry';

export type SpecFamily = Family;
export type { Material };

export interface Spec {
  /** family — P·G·V(JIS) · S(S 계열) · AS(AS568) · M(미터) */
  l: SpecFamily;
  /** 형번 */
  no: string;
  /** 내경 ID (mm) */
  id: number;
  /** 두께 W (mm) */
  w: number;
  /** 표준 (카탈로그 std) — 없으면 family로 추정 */
  std?: string;
  /** 카탈로그 key — 문의서 줄을 같은 규격끼리 합칠 때 쓴다 */
  key?: string;
}

/** 재질 8종 — 전부 자체 생산 */
export const MATERIALS: Material[] = ALL_MATERIALS;

export function specName(s: Spec): string {
  return s.l === 'AS' ? 'AS568-' + s.no : s.no;
}

const STD_LABEL: Record<string, string> = {
  'JIS B2401': 'JIS B 2401',
  'KS B 2805': 'KS B 2805',
  AS568: 'AS568',
  'ISO 3601': 'ISO 3601-1',
  'S series': 'S series',
  Metric: 'Metric',
};
const FAMILY_STD: Record<SpecFamily, string> = { P: 'JIS B2401', G: 'JIS B2401', V: 'JIS B2401', S: 'S series', AS: 'AS568', M: 'ISO 3601' };

export function specStd(s: Spec): string {
  const std = s.std ?? FAMILY_STD[s.l];
  return STD_LABEL[std] ?? std;
}

/**
 * 품목 표기 규칙 — 「형번 · 재질 · 표준」 순서 하나로 고정.
 * 카드·티켓·알림에 찍히는 이름이 전부 이 함수에서 나온다 (검색엔진·AI가 같은 문자열을 읽는다).
 */
export function productName(s: Spec, mat?: Material | null, noMat = '재질 미지정'): string {
  return `${specName(s)} · ${mat || noMat} · ${specStd(s)}`;
}

export type FileKind = 'pdf' | 'dxf' | 'dwg' | 'xlsx' | 'img';

export function kindOf(nm: string): FileKind | null {
  const e = (nm.split('.').pop() || '').toLowerCase();
  if (e === 'pdf') return 'pdf';
  if (e === 'dxf') return 'dxf';
  if (e === 'dwg') return 'dwg';
  if (e === 'xlsx' || e === 'csv') return 'xlsx';
  if (['jpg', 'jpeg', 'png', 'webp'].includes(e)) return 'img';
  return null;
}

// ===== 응답 타입 =====

export interface QuoteItem {
  s: Spec;
  /** 비어 있으면 미정 — 담당자가 고객에게 묻는다 (NBR로 채우지 않는다) */
  mat: Material | null;
  qty: number | null;
}

type RespCore =
  | { kind: 'spec'; s: Spec; mat: Material | null; qty: number; conf: number; src: string | null }
  | { kind: 'multi'; items: QuoteItem[] }
  | { kind: 'photo' }
  | { kind: 'advice'; adv: { tx: string; ch: string[] } }
  | { kind: 'esc'; why: string; draft: string }
  | { kind: 'ticket'; no: string; delivered?: boolean }
  | { kind: 'notice'; msg: string };

/**
 * 응답 카드 데이터. `line`은 AI(/api/ask)가 직접 작성한 응답 문장 —
 * 있으면 사전 템플릿 대신 그대로 출력한다 («강조» 마크 지원).
 */
export type Resp = RespCore & { line?: string; lines?: LineOp[] };

export interface AttachedFile {
  name: string;
  size: number;
  kind: FileKind;
}

/** 파일 종류별 용량 한도 (MB) */
export const SIZE_LIMIT: Record<string, number> = {
  pdf: 50, dxf: 50, dwg: 50, jpg: 50, jpeg: 50, png: 50, webp: 50, xlsx: 50, csv: 50
};
// 2026-11-27: 도면 원본을 받기 위해 1개 50MB · 한 번에 10개 (AI는 읽을 수 있는 크기만 읽고, 원본은 담당자에게 그대로 전달)

export const MAX_FILES = 10;

/** 입력창 글자 수 상한 — 서버(/api/ask)도 같은 값으로 재검증한다 */
export const MAX_TEXT = 5000;
