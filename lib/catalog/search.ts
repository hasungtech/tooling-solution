// 카탈로그 검색 — AI 도구(search_catalog)와 서버 폴백 트리아지가 공유하는 조회 계층.
// 품번 해석(findPartKey)이 한 곳에 있어 "TSD-G-3D-08.5", "TSD-G 3D 8.5", "TSE-H B2 6" 같은 표기가
// AI 경로와 폴백에서 똑같이 읽힌다.

import { CATALOG, fmtD } from './data';
import { MEDIA_GUIDE } from './materials';
import type { Family, MediaGuide, SpecRecord } from './types';
import { normalizeNumbers } from '../numbers';

export interface SearchQuery {
  part_no?: string;
  /** 공구 직경 D (mm) */
  id_mm?: number;
  /** 유효장 L1 (mm) — 필요 깊이 */
  w_mm?: number;
  /** 시리즈 코드 (TSD-G 등) */
  standard?: string;
  /** 피삭재 (SUS304, SCM440 …) */
  media?: string;
  /** drill | endmill | reamer */
  tool?: string;
  /** 드릴 깊이 배수 3·5·10·15·20 */
  xd?: number;
  /** 내부 급유 */
  coolant?: boolean;
  /** square | ball | corner | straight | helical | spot90 */
  shape?: string;
}

export interface SearchResult {
  exact: SpecRecord[];
  near: (SpecRecord & { distance: number })[];
  media_guide: MediaGuide | null;
}

const BY_KEY = new Map(CATALOG.map(r => [r.key, r]));

const PART = /\b(TS[DERT]-?[A-Z]{1,2})[\s_-]*((?:(?:SQ[24]|B[24]|CR4R\d{3}|RM)V\d{1,3}T\d{2,3}(?:S\d{1,2})?|H?(?:SQ[24]|CR[24]R\d{3}|B2)E\d{1,2}(?:P\d)?(?:T\d{2,3})?(?:S\d{1,2})?|SB2|M\d{1,2}(?:P\d)?CS|PF(?=[\s_-])|KW\d{2}|TSR(?=[\s_-])|CC4|HPC|DBR|LN3|TNB2E\d{1,2}|CD3|BK[35]|K[RZ]\d{2}|SQ4ST|RHS|PL(?=[\s_-])|RH5|RM(?=[\s_-])|W[35](?=[\s_-])|CR5R\d{3}|SQ5(?=[\s_-])|B4(?=[\s_-])|RH(?=[\s_-])|SQI|BI(?=[\s_-])|RN7|D(?:SQ|B)2(?=[\s_-])|HM[BR]|BD(?=[\s_-])|F(?:8|10|12)R?L?(?=[\s_-])|CB[567]|CT6|STBI?|LH(?=[\s_-])|SF4L?|GL(?=[\s_-])|VX|BT(?=[\s_-])|J[CF]\d{2}|EX[PT]\d{2,3}|[ZPT][346](?=[\s_-])|J(?:2|4|8|12)(?=[\s_-]|$)|HLML?|HLD|BS[WF]\d{2}|BA\d|PG\d{1,2}|TR\d{2}|AC\d{2,3}|UE\d{2}|NPS\d{2,3}|RN\d{2}|CT[RB]|SPF|F[GR]\d{2}|S[A-HJ-N][DSA]|[AB]\d{3}|D(?:SQ|B)\d|WD\d{3,4}|WM\d{3}|DA\d{2}|OR\d{2}|LP\d{3}|DC[BDF]|1F\d{2,3}|HX|TX|SG|MJ\d{1,2}|NPTF\d{1,3}|EGU[CF]\d{2}(?:SP|CU)|EGM\d{1,2}(?=[\s_-]|$)|8F|DG|BP|TP50S?|BC\d{2}|RC\d{1,3}|NPT\d{1,3}|G\d{1,3}|EGM\d{1,2}(?:SP|CU)|M\d{1,2}(?:P\d)?(?:SP|CU|LH|HD|CI)|W\d{2}|\d{2,3}W\d{2}|\d{1,2}DC?|SQ\d|B\d|CR\d(?:R\d{3})?|HF\d|TB\d|BL\d|OV\d|T\d{2}|PB\d{2}|H7|HR|KS\d{2}|TS|U[CF]\d{2}|UC|RD|CV|DM\d{2,3}|BB\d|E8|F1|UP\d|DN\d|CP\d|PC|IN|X90|142|120|100|90|82|60|45|30|M\d{1,2}(?:P\d)?|MF\d{1,2}|P)(?:N\d{2})?L?I?)?(?:[\s_-]*[⌀ØΦφD]?\s*(\d{1,2}(?:\.\d{1,2})?)(?![\d.]))?/;

/** 자유 문장 또는 품번 문자열에서 카탈로그 key를 찾는다. 없으면 null (없는 품번을 만들지 않는다). */
export function findPartKey(text: string): string | null {
  const tx = normalizeNumbers(text).toUpperCase();
  const m = tx.match(PART);
  if (!m) return null;
  const series = m[1].includes('-') ? m[1] : `${m[1].slice(0, 3)}-${m[1].slice(3)}`;
  // 나사 기준 품번(TSD-ST-M6, TSE-TM-M10)은 직경 없이도 찾는다
  if (m[2] && (/^(M|U[CF]\d)/.test(m[2]) || !m[3])) {
    const hit = CATALOG.find(r => r.key.startsWith(`${series}-${m[2]}-`));
    if (hit) return hit.key;
  }
  if (!m[3]) return null;
  const d = parseFloat(m[3]);
  if (m[2]) {
    const key = `${series}-${m[2]}-${fmtD(d)}`;
    if (BY_KEY.has(key)) return key;
    // 지름 표기 자릿수가 달라도(33.4 ↔ 33.40) 같은 타입 안에서 먼저 찾는다
    const same = CATALOG.find(r => r.std === series && r.key.startsWith(`${series}-${m[2]}-`) && Math.abs(r.id_mm - d) < 0.011);
    if (same) return same.key;
  }
  const hit = CATALOG.find(r => r.std === series && Math.abs(r.id_mm - d) < 0.01);
  return hit ? hit.key : null;
}

/** key 또는 품번 표기로 레코드 조회 */
export function byKey(keyOrText: string): SpecRecord | undefined {
  const direct = BY_KEY.get(keyOrText);
  if (direct) return direct;
  const key = findPartKey(keyOrText);
  return key ? BY_KEY.get(key) : undefined;
}

/** 직경 일치 허용 오차 — 표준 직경은 0.1mm 단위이므로 ±0.05 */
export const tolId = (_id: number) => 0.05;
export const TOL_W = 999;
const FAM: Record<string, Family> = { drill: 'D', endmill: 'E', reamer: 'R', tap: 'T' };
const distance = (r: SpecRecord, id: number) => Math.abs(r.id_mm - id);

function matches(r: SpecRecord, q: SearchQuery): boolean {
  if (q.tool && FAM[q.tool] && r.family !== FAM[q.tool]) return false;
  if (q.standard) {
    // 시리즈 코드(TSE-H)는 정확히 일치 — 'TSE-H'가 TSE-HP·TSE-HF까지 끌어오지 않게. 'TSD'처럼 짧은 접두어만 앞부분 일치
    const qs = q.standard.toUpperCase().replace(/\s/g, '');
    if (r.std !== qs && !(qs.length <= 3 && r.std.startsWith(qs))) return false;
  }
  if (q.xd && r.family === 'D' && r.xd !== q.xd) return false;
  if (q.coolant != null && r.family === 'D' && r.coolant !== q.coolant) return false;
  if (q.shape && r.shape !== q.shape) return false;
  if (q.w_mm && r.w_mm < q.w_mm) return false; // 필요 깊이보다 짧은 공구는 제외
  return true;
}

const PRIMARY: Record<string, RegExp> = { D: /^\d+DC?$/, E: /^(SQ\d|B\d|CR\d(R\d{3})?)$/, R: /^(H7|P)$/ };
const special = (r: SpecRecord) => { const v = r.no.slice(r.std.length + 1).replace(/-[^-]+$/, ''); const re = PRIMARY[r.family]; return re && !re.test(v) ? 1 : 0; };

export function search(q: SearchQuery): SearchResult {
  const out: SearchResult = { exact: [], near: [], media_guide: null };

  if (q.part_no) {
    const hit = byKey(q.part_no);
    if (hit) out.exact.push(hit);
    else {
      const norm = normalizeNumbers(q.part_no).toUpperCase().replace(/\s/g, '');
      out.near.push(...CATALOG.filter(r => r.key.toUpperCase().startsWith(norm)).slice(0, 8).map(r => ({ ...r, distance: 0 })));
    }
  }

  if (q.id_mm != null) {
    const id = q.id_mm;
    const pool = CATALOG.filter(r => matches(r, q));
    // 같은 지름이면 기본 타입(3D·5DC, SQ4, H7 …)을 특수 타입(이중 선단각·스터브·길이 옵션 등)보다 먼저 권한다
    const scored = pool.map(r => ({ ...r, distance: distance(r, id) })).sort((a, b) => (Math.abs(a.distance - b.distance) < 1e-6 ? 0 : a.distance - b.distance) || special(a) - special(b) || (q.coolant == null ? Number(a.coolant) - Number(b.coolant) : 0) || a.w_mm - b.w_mm);
    out.exact.push(...scored.filter(r => r.distance <= tolId(id)).slice(0, 12));
    if (!out.exact.length) out.near.push(...scored.slice(0, 5));
  } else if (q.standard || q.tool) {
    out.near.push(...CATALOG.filter(r => matches(r, q)).slice(0, 10).map(r => ({ ...r, distance: 0 })));
  }

  if (q.media) out.media_guide = MEDIA_GUIDE.find(g => g.pattern.test(q.media!)) ?? null;

  const seen = new Set<string>();
  out.exact = out.exact.filter(r => !seen.has(r.key) && seen.add(r.key));
  out.near = out.near.filter(r => !seen.has(r.key) && seen.add(r.key));
  return out;
}

/** 같은 직경의 다른 시리즈 — 대체 후보 4개 */
export function crossReference(rec: SpecRecord): SpecRecord[] {
  return CATALOG.filter(r => r.family === rec.family && r.std !== rec.std && Math.abs(r.id_mm - rec.id_mm) < 0.01).slice(0, 4);
}

/** 직경에 가장 가까운 범용 드릴 — 허용 오차 밖이면 null (두 번째 인자는 호환용) */
export function nearestByDims(id: number, _w?: number): SpecRecord | null {
  const hit = CATALOG.filter(r => r.std === 'TSD-G').sort((a, b) => distance(a, id) - distance(b, id))[0];
  return hit && distance(hit, id) <= tolId(id) ? hit : null;
}

export function detectMedia(text: string): MediaGuide | null {
  return MEDIA_GUIDE.find(g => g.pattern.test(text)) ?? null;
}
