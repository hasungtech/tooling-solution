// Tooling Solution 공구 카탈로그 — 시리즈 × 직경으로 생성한다.
//
// 치수 근거:
//  - 초경 드릴 3D·5D: DIN 6537 K(짧은형)·L(긴형) 계열 치수 구간 (참고치)
//  - 초경 엔드밀: DIN 6527 계열 (참고치)
//  - 심공·리머·센터: 업계 통용 치수 (참고치)
// 모두 verified:false — 생산 파트너 확정 도면이 들어오면 해당 구간을 true로 바꾼다.
// 단가·재고·납기는 두지 않는다.

import type { Family, SpecRecord } from './types';

/** 직경 표기 — 8 → '08.0', 8.5 → '08.5' */
export function fmtD(d: number): string {
  return d.toFixed(1).padStart(4, '0');
}
/** 유효장 표기 (호환용 이름) */
export function fmtW(w: number): string {
  return Number.isInteger(w) ? String(w) : String(+w.toFixed(2));
}

const r1 = (x: number) => Math.round(x * 10) / 10;
const range = (a: number, b: number, step: number) => {
  const out: number[] = [];
  for (let x = a; x <= b + 1e-9; x += step) out.push(r1(x));
  return out;
};

// DIN 6537 K (3×D) · L (5×D) 구간: [D 상한, L1(3D), L(3D), L1(5D), L(5D), 생크]
const DIN6537: [number, number, number, number, number, number][] = [
  [3.75, 20, 62, 28, 66, 6],
  [4.75, 24, 66, 36, 74, 6],
  [6.0, 28, 66, 44, 82, 6],
  [7.0, 34, 79, 53, 91, 8],
  [8.0, 41, 79, 53, 91, 8],
  [10.0, 47, 89, 61, 103, 10],
  [12.0, 55, 102, 71, 118, 12],
  [14.0, 60, 107, 77, 124, 14],
  [16.0, 65, 115, 83, 133, 16],
  [18.0, 73, 123, 93, 143, 18],
  [20.0, 79, 131, 101, 153, 20],
];
const din6537 = (d: number, xd: 3 | 5) => {
  const row = DIN6537.find(r => d <= r[0] + 1e-9) ?? DIN6537[DIN6537.length - 1];
  return xd === 3 ? { l1: row[1], l: row[2], sh: row[5] } : { l1: row[3], l: row[4], sh: row[5] };
};

const SRC_DIN6537 = 'DIN 6537 기준 참고치';
const SRC_DIN6527 = 'DIN 6527 기준 참고치';
const SRC_IND = '업계 통용 치수 참고치';

const rec = (
  family: Family, std: string, suffix: string, d: number, l1: number, l: number, sh: number,
  flutes: number, xd: number, shape: string, coolant: boolean, source: string,
): SpecRecord => {
  const key = `${std}-${suffix ? suffix + '-' : ''}${fmtD(d)}`;
  return { key, std, family, no: key, id_mm: d, w_mm: l1, l_mm: l, d_mm: sh, flutes, xd, shape, coolant, source, verified: false };
};

const list: SpecRecord[] = [];

// ── 드릴 ──────────────────────────────────────────────
// TSD-G 범용 (2날) 3D·5D, 일반 / 오일홀(C) — ⌀3.0–20.0, 0.1mm 단위
for (const d of range(3.0, 20.0, 0.1)) {
  for (const xd of [3, 5] as const) {
    const m = din6537(d, xd);
    list.push(rec('D', 'TSD-G', `${xd}D`, d, m.l1, m.l, m.sh, 2, xd, 'point', false, SRC_DIN6537));
    list.push(rec('D', 'TSD-G', `${xd}DC`, d, m.l1, m.l, m.sh, 2, xd, 'point', true, SRC_DIN6537));
  }
}
// TSD-HF 고이송 3날 오일홀 3D·5D — ⌀4.0–16.0, 0.5mm 단위
for (const d of range(4.0, 16.0, 0.5)) {
  for (const xd of [3, 5] as const) {
    const m = din6537(d, xd);
    list.push(rec('D', 'TSD-HF', `${xd}DC`, d, m.l1, m.l, m.sh, 3, xd, 'point', true, SRC_DIN6537));
  }
}
// TSD-AL 비철 고나선 3D·5D — ⌀3.0–20.0, 0.5mm 단위
for (const d of range(3.0, 20.0, 0.5)) {
  for (const xd of [3, 5] as const) {
    const m = din6537(d, xd);
    list.push(rec('D', 'TSD-AL', `${xd}D`, d, m.l1, m.l, m.sh, 2, xd, 'point', false, SRC_DIN6537));
  }
}
// TSD-DH 깊은구멍 MQL 10D·15D·20D — ⌀3.0–12.0, 0.5mm 단위
for (const d of range(3.0, 12.0, 0.5)) {
  for (const xd of [10, 15, 20]) {
    const l1 = Math.round(d * xd + d * 1.5);
    const sh = d <= 6 ? 6 : d <= 8 ? 8 : d <= 10 ? 10 : 12;
    const l = Math.round(l1 + 40 + sh * 0.5);
    list.push(rec('D', 'TSD-DH', `${xd}DC`, d, l1, l, sh, 2, xd, 'point', true, SRC_IND));
  }
}
// TSD-C 센터·NC 스팟 드릴 90° — 대표 직경
for (const d of [3, 4, 5, 6, 8, 10, 12, 16, 20]) {
  const sh = d;
  list.push(rec('D', 'TSD-C', '90', d, Math.round(d * 1.5), d <= 6 ? 50 : d <= 10 ? 63 : 75, sh, 2, 0, 'spot90', false, SRC_IND));
}
// TSD-PR 정밀 더블마진 3D — ⌀3.0–20.0, 0.5mm 단위
for (const d of range(3.0, 20.0, 0.5)) {
  const m = din6537(d, 3);
  list.push(rec('D', 'TSD-PR', '3DC', d, m.l1, m.l, m.sh, 2, 3, 'point', true, SRC_DIN6537));
}

// ── 엔드밀 ────────────────────────────────────────────
const EM_D = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 16, 20];
const emDims = (d: number) => {
  const l1 = Math.max(3, Math.round(d * 2.5));
  const l = d <= 3 ? 50 : d <= 6 ? 57 : d <= 8 ? 63 : d <= 10 ? 72 : d <= 12 ? 83 : d <= 16 ? 92 : 104;
  const sh = d <= 6 ? 6 : d;
  return { l1, l, sh };
};
// 스퀘어 4날: 범용(G) · SUS(S) · 고경도(H) · 내열합금(NT) / 2날·3날 알루미늄(AL)
for (const [std, fl] of [['TSE-G', 4], ['TSE-S', 4], ['TSE-H', 4], ['TSE-NT', 4], ['TSE-AL', 3]] as [string, number][]) {
  for (const d of EM_D) {
    if (std === 'TSE-NT' && d < 3) continue;
    const m = emDims(d);
    list.push(rec('E', std, `SQ${fl}`, d, m.l1, m.l, m.sh, fl, 0, 'square', false, SRC_DIN6527));
  }
}
// 볼 2날 (고경도) — R = D/2
for (const d of EM_D) {
  const m = emDims(d);
  list.push({ ...rec('E', 'TSE-H', 'B2', d, Math.max(2, Math.round(d * 1.5)), m.l, m.sh, 2, 0, 'ball', false, SRC_DIN6527), note: `R${fmtW(d / 2)}` });
}
// 코너R 4날 (고경도·SUS) — 대표 R
for (const std of ['TSE-H', 'TSE-S']) {
  for (const d of [4, 6, 8, 10, 12, 16, 20]) {
    const m = emDims(d);
    const r = d <= 6 ? 0.5 : d <= 12 ? 1.0 : 2.0;
    list.push({ ...rec('E', std, `CR4`, d, m.l1, m.l, m.sh, 4, 0, 'corner', false, SRC_DIN6527), note: `R${r}` });
  }
}

// ── 리머 ──────────────────────────────────────────────
// TSR-ST 스트레이트 · TSR-HX 헬리컬, H7 — ⌀3.0–20.0, 0.5mm 단위
for (const d of range(3.0, 20.0, 0.5)) {
  const fl = d < 6 ? 4 : 6;
  const l1 = Math.round(Math.max(12, d * 2));
  const l = d <= 6 ? 60 : d <= 10 ? 75 : d <= 14 ? 90 : 100;
  const sh = d <= 6 ? 6 : Math.ceil(d);
  list.push({ ...rec('R', 'TSR-ST', 'H7', d, l1, l, sh, fl, 0, 'straight', false, SRC_IND), note: 'H7' });
  list.push({ ...rec('R', 'TSR-HX', 'H7', d, l1, l, sh, fl, 0, 'helical', false, SRC_IND), note: 'H7' });
}

const byKeyMap = new Map<string, SpecRecord>();
for (const r of list) byKeyMap.set(r.key, r);

export const CATALOG: SpecRecord[] = [...byKeyMap.values()];
export const CATALOG_COUNT = CATALOG.length;
export const VERIFIED_COUNT = CATALOG.filter(r => r.verified).length;
export const IMPORTED_COUNT = 0;

/** 시리즈별 품번 수 */
export const COUNT_BY_STD: Record<string, number> = CATALOG.reduce<Record<string, number>>((acc, r) => {
  acc[r.std] = (acc[r.std] ?? 0) + 1;
  return acc;
}, {});

/** 시리즈 설명 (한국어 — AI 프롬프트·화면 공용) */
export const SERIES: Record<string, { name: string; use: string; groups: string }> = {
  'TSD-G': { name: '범용 초경 드릴', use: '탄소강·합금강·주철 일반 구멍. 3D·5D, 일반/오일홀(C)', groups: 'P·K·M' },
  'TSD-HF': { name: '고이송 3날 오일홀 드릴', use: '양산 사이클 단축 (자동차 부품 등)', groups: 'P·K' },
  'TSD-AL': { name: '비철 고나선 드릴', use: '알루미늄·동합금, 칩 배출 우선', groups: 'N' },
  'TSD-DH': { name: '깊은구멍 MQL 드릴', use: '10D·15D·20D 심공, 내부 급유', groups: 'P·K·M' },
  'TSD-C': { name: '센터·NC 스팟 드릴 90°', use: '구멍 위치 잡기·모따기', groups: 'P·M·K·N·H' },
  'TSD-PR': { name: '정밀 더블마진 드릴', use: '진원도·직진도 요구 구멍', groups: 'P·M·K' },
  'TSE-G': { name: '범용 엔드밀 4날', use: '탄소강·합금강 일반 가공', groups: 'P·K' },
  'TSE-S': { name: 'SUS용 엔드밀', use: '스테인리스 — 구성인선 억제', groups: 'M' },
  'TSE-H': { name: '고경도 엔드밀', use: '열처리 금형강(HRC 45~65) — 스퀘어·볼·코너R', groups: 'H·P' },
  'TSE-NT': { name: '내열합금 엔드밀', use: '인코넬·티타늄', groups: 'S' },
  'TSE-AL': { name: '알루미늄 엔드밀 3날', use: '비철 고속 가공', groups: 'N' },
  'TSR-ST': { name: '스트레이트 리머 H7', use: '관통 구멍 마무리', groups: 'P·K·N' },
  'TSR-HX': { name: '헬리컬 리머 H7', use: '막힌 구멍·칩 배출 중요', groups: 'P·M·K' },
};
