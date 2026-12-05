// 카탈로그 검색 — AI 도구(search_catalog)와 서버 폴백 트리아지가 공유하는 조회 계층.
// 형번 해석(findPartKey)이 한 곳에 있어 "P11.2", "AS568A-214", "BS214", "2-214", "MS28775-214",
// "NAS1612-4", "S18", "V150", "25x2,65" 같은 표기가 AI 경로와 폴백에서 똑같이 읽힌다.

import { CATALOG, fmtW } from './data';
import { MEDIA_GUIDE } from './materials';
import type { MediaGuide, SpecRecord } from './types';
import { normalizeNumbers, QTY_RE } from '../numbers';

export interface SearchQuery {
  part_no?: string;
  id_mm?: number;
  w_mm?: number;
  standard?: string;
  media?: string;
}

export interface SearchResult {
  exact: SpecRecord[];
  near: (SpecRecord & { distance: number })[];
  media_guide: MediaGuide | null;
}

const BY_KEY = new Map(CATALOG.map(r => [r.key, r]));
const has = (key: string) => BY_KEY.has(key);
const asKey = (n: string) => `AS568-${n.padStart(3, '0')}`;

// 항공·군용 규격 별칭 — 대시 번호가 AS568과 같은 계열 / 튜브 호칭(9xx 보스용)인 계열
const MIL_AS = /(?:MS\s*28775|MS\s*29513|NAS\s*1611|M\s*83248\s*\/\s*1|M\s*83461\s*\/\s*1|M\s*25988\s*\/\s*1)\s*-\s*(\d{3})(?!\d)/;
const MIL_BOSS = /(?:MS\s*28778|MS\s*29512|NAS\s*1612|M\s*83248\s*\/\s*2|M\s*83461\s*\/\s*2)\s*-\s*(\d{1,2})(?!\d)/;
// AS568 명시 표기: AS568-214 · AS568A 214 · SAE AS568 · ARP568 · BS214(BS 1806) · Parker 2-214 / 3-904 · Dash 214
const AS_EXPLICIT = /(?:(?:SAE\s*)?A(?:S|RP)\s*-?\s*568[A-F]?|\bBS\s*(?:1806)?)\s*[-‐–#]?\s*(\d{3})(?!\d)|(?<![\d.])[23]\s*-\s*(\d{3})(?!\d)|\bDASH\s*[-#]?\s*(\d{3})(?!\d)/g;
// JIS P·G·V (소수 호칭 P11.2, A 접미 P22A) — 뒤에 재질명이 붙어도 읽는다(P22NBR)
const PGV = /(?<![A-Z0-9])([PGV])\s?(\d{1,4}(?:\.\d)?)(A?)(?![\d×X]|\.\d)/g;
// S 계열 — 뒤에 글자가 붙으면 강재 기호(S45C·SUS304)로 보고 읽지 않는다
const S_SERIES = /(?<![A-Z0-9])S\s?(\d{1,3}(?:\.\d)?)(?![A-Z\d×X]|\.\d)/g;
// 미터 호칭 ID×W
const METRIC = /(?<![\d.])(\d{1,4}(?:\.\d{1,2})?)\s*[X×*]\s*(\d{1,2}(?:\.\d{1,2})?)(?![\d.])/g;
// 접두어 없는 세 자리 수 — 온도·압력·길이·날짜·금액이 아닌 경우만 AS568 대시 번호로 본다
const BARE3 = /(?<![\d.A-Z/])(\d{3})(?![\d]|\.\d)(?!\s*(?:°|º|℃|℉|C\b|F\b|MM\b|CM\b|M\b|BAR|PSI|MPA|KPA|KG\b|G\b|L\b|RPM|HZ|V\b|W\b|%|도|일|日|天|DAYS?\b|HOURS?\b|H\b|시간|분|MIN\b|원|円|元|\$|€))/g;

/**
 * 자유 문장 또는 형번 문자열에서 카탈로그 key를 찾는다. 없으면 null.
 * 순서: 항공·군용 별칭 → AS568 명시 → JIS P·G·V → S 계열 → 미터 ID×W → 접두어 없는 세 자리 수.
 * 각 단계는 «카탈로그에 실제로 있는 형번»만 돌려준다 (없는 형번을 만들지 않는다).
 */
export function findPartKey(text: string): string | null {
  const tx = normalizeNumbers(text).replace(new RegExp(QTY_RE.source, 'gi'), ' ').toUpperCase();

  let m = tx.match(MIL_AS);
  if (m && has(asKey(m[1]))) return asKey(m[1]);
  m = tx.match(MIL_BOSS);
  if (m && has(asKey('9' + m[1].padStart(2, '0')))) return asKey('9' + m[1].padStart(2, '0'));

  for (const x of tx.matchAll(AS_EXPLICIT)) {
    const n = x[1] ?? x[2] ?? x[3];
    if (n && has(asKey(n))) return asKey(n);
  }
  for (const x of tx.matchAll(PGV)) {
    const key = `${x[1]}${x[2]}${x[3]}`;
    if (has(key)) return key;
  }
  for (const x of tx.matchAll(S_SERIES)) {
    const key = `S${x[1]}`;
    if (has(key)) return key;
  }
  for (const x of tx.matchAll(METRIC)) {
    const key = `${parseFloat(x[1])}×${fmtW(parseFloat(x[2]))}`;
    if (has(key)) return key;
  }
  for (const x of tx.matchAll(BARE3)) {
    if (has(asKey(x[1]))) return asKey(x[1]);
  }
  return null;
}

/** key 또는 형번 표기로 레코드 조회 */
export function byKey(keyOrText: string): SpecRecord | undefined {
  const direct = BY_KEY.get(keyOrText);
  if (direct) return direct;
  const key = findPartKey(keyOrText);
  return key ? BY_KEY.get(key) : undefined;
}

/** 치수 근접 허용 오차 — 대구경일수록 공차가 커지므로 내경 비례(최소 0.6mm) */
export const tolId = (id: number) => Math.max(0.6, id * 0.006);
export const TOL_W = 0.5;
const distance = (r: SpecRecord, id: number, w?: number) => Math.abs(r.id_mm - id) + (w != null ? Math.abs(r.w_mm - w) * 1.4 : 0);

export function search(q: SearchQuery): SearchResult {
  const out: SearchResult = { exact: [], near: [], media_guide: null };

  if (q.part_no) {
    const hit = byKey(q.part_no);
    if (hit) out.exact.push(hit);
    else {
      // 접두 일치 (예: 'P2' → P20, P21, ...)
      const norm = normalizeNumbers(q.part_no).toUpperCase().replace(/\s/g, '');
      out.near.push(
        ...CATALOG.filter(r => r.key.toUpperCase().startsWith(norm))
          .slice(0, 8)
          .map(r => ({ ...r, distance: 0 }))
      );
    }
  }

  if (q.id_mm != null) {
    const id = q.id_mm;
    const w = q.w_mm;
    const scored = CATALOG.map(r => ({ ...r, distance: distance(r, id, w) })).sort((a, b) => a.distance - b.distance);
    const close = scored.filter(r => Math.abs(r.id_mm - id) <= tolId(id) && (w == null || Math.abs(r.w_mm - w) <= TOL_W));
    // 일치 = 표준 공차 안 (내경 ±0.15mm 또는 0.5% 중 큰 값 · 두께 ±0.05mm) — 예: 내경 21.7 × 두께 2.4 → P22(21.8 × 2.4)
    const isMatch = (r: SpecRecord) => Math.abs(r.id_mm - id) <= Math.max(0.15, id * 0.005) && (w == null || Math.abs(r.w_mm - w) <= 0.05);
    out.exact.push(...close.filter(isMatch));
    out.near.push(...close.filter(r => !isMatch(r)).slice(0, 5));
    if (!close.length) out.near.push(...scored.slice(0, 3)); // 참고용 최근접 3
  }

  if (q.standard) {
    const std = q.standard.toUpperCase();
    if (!q.part_no && q.id_mm == null) {
      out.near.push(
        ...CATALOG.filter(r => r.std.toUpperCase().includes(std)).slice(0, 10).map(r => ({ ...r, distance: 0 }))
      );
    }
  }

  if (q.media) {
    out.media_guide = MEDIA_GUIDE.find(g => g.pattern.test(q.media!)) ?? null;
  }

  // 중복 제거
  const seen = new Set<string>();
  out.exact = out.exact.filter(r => !seen.has(r.key) && seen.add(r.key));
  out.near = out.near.filter(r => !seen.has(r.key) && seen.add(r.key));
  return out;
}

/** 표준 간 교차 참조 — 다른 표준의 치수 근접 규격, 가까운 순 4개 (P22 ≈ AS568-118 등) */
export function crossReference(rec: SpecRecord): SpecRecord[] {
  return CATALOG.filter(
    r => r.std !== rec.std && Math.abs(r.id_mm - rec.id_mm) <= tolId(rec.id_mm) && Math.abs(r.w_mm - rec.w_mm) <= TOL_W
  )
    .sort((a, b) => distance(a, rec.id_mm, rec.w_mm) - distance(b, rec.id_mm, rec.w_mm))
    .slice(0, 4);
}

/** 치수에 가장 가까운 규격 — 허용 오차 밖이면 null */
export function nearestByDims(id: number, w: number): SpecRecord | null {
  let best: SpecRecord | null = null;
  let score = Infinity;
  for (const r of CATALOG) {
    const v = distance(r, id, w);
    if (v < score) { score = v; best = r; }
  }
  return best && Math.abs(best.id_mm - id) <= tolId(id) && Math.abs(best.w_mm - w) <= TOL_W ? best : null;
}

export function detectMedia(text: string): MediaGuide | null {
  return MEDIA_GUIDE.find(g => g.pattern.test(text)) ?? null;
}
