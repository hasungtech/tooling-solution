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

// TSD-G 중간 깊이 8D·12D 오일홀 — ⌀3.0–16.0, 0.5mm 단위
const deep = (d: number, xd: number) => {
  const l1 = Math.round(d * xd + d * 1.5);
  const sh = d <= 6 ? 6 : d <= 8 ? 8 : d <= 10 ? 10 : d <= 12 ? 12 : d <= 14 ? 14 : 16;
  return { l1, l: Math.round(l1 + 36 + sh * 0.5), sh };
};
for (const d of range(3.0, 16.0, 0.5)) {
  for (const xd of [8, 12]) {
    const m = deep(d, xd);
    list.push(rec('D', 'TSD-G', `${xd}DC`, d, m.l1, m.l, m.sh, 2, xd, 'point', true, SRC_IND));
  }
}
// TSD-DH 초심공 25D·30D — ⌀3.0–10.0, 0.5mm 단위
for (const d of range(3.0, 10.0, 0.5)) {
  for (const xd of [25, 30]) {
    const m = deep(d, xd);
    list.push(rec('D', 'TSD-DH', `${xd}DC`, d, m.l1, m.l, m.sh, 2, xd, 'point', true, SRC_IND));
  }
}
// TSD-SU 스테인리스 전용 · TSD-NT 내열합금·티타늄 전용 — 오일홀 3D·5D, ⌀3.0–16.0, 0.5mm 단위
for (const std of ['TSD-SU', 'TSD-NT']) {
  for (const d of range(3.0, 16.0, 0.5)) {
    for (const xd of [3, 5] as const) {
      const m = din6537(d, xd);
      list.push(rec('D', std, `${xd}DC`, d, m.l1, m.l, m.sh, 2, xd, 'point', true, SRC_DIN6537));
    }
  }
}
// TSD-HD 고경도강(HRC 50–65) 드릴 3D — ⌀3.0–12.0, 0.5mm 단위
for (const d of range(3.0, 12.0, 0.5)) {
  const m = din6537(d, 3);
  list.push(rec('D', 'TSD-HD', '3D', d, m.l1, m.l, m.sh, 2, 3, 'point', false, SRC_DIN6537));
}
// TSD-FB 평저(180°) 드릴 — 2D 일반 / 3D 오일홀, ⌀3.0–20.0, 0.5mm 단위
for (const d of range(3.0, 20.0, 0.5)) {
  const m = din6537(d, 3);
  list.push(rec('D', 'TSD-FB', '2D', d, Math.round(d * 2 + 4), m.l, m.sh, 2, 2, 'flat180', false, SRC_IND));
  if (d >= 4) list.push(rec('D', 'TSD-FB', '3DC', d, m.l1, m.l, m.sh, 2, 3, 'flat180', true, SRC_DIN6537));
}
// TSD-MC 마이크로 드릴 — 5D 일반 ⌀0.5–2.9 / 10D·20D 오일홀 ⌀1.0–2.9, 0.1mm 단위, 생크 3mm
for (const d of range(0.5, 2.9, 0.1)) {
  list.push(rec('D', 'TSD-MC', '5D', d, Math.round(d * 5 * 10 + 15) / 10, 38, 3, 2, 5, 'point', false, SRC_IND));
  if (d >= 1.0) {
    for (const xd of [10, 20]) list.push(rec('D', 'TSD-MC', `${xd}DC`, d, Math.round(d * (xd + 1.5) * 10) / 10, xd === 10 ? 50 : 70, 3, 2, xd, 'point', true, SRC_IND));
  }
}
// TSD-ST 탭 하공 + 90° 면취 일체 스텝 드릴 — 미터 보통나사 M3–M16 (key의 직경 = 하공 직경)
for (const [mz, dd] of [[3, 2.5], [4, 3.3], [5, 4.2], [6, 5.0], [8, 6.8], [10, 8.5], [12, 10.2], [14, 12.0], [16, 14.0]] as [number, number][]) {
  const m = din6537(mz, 3);
  list.push({ ...rec('D', 'TSD-ST', `M${mz}`, dd, Math.round(dd * 3 + 4), m.l + 4, Math.max(6, Math.ceil(mz)), 2, 3, 'step', mz >= 6, SRC_IND), note: `탭 하공 ⌀${dd} + 90° 면취 ⌀${mz + 0.5}` });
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

// TSE-HP 다이내믹(트로코이달) 가변리드 6날 — 스퀘어·코너R, ⌀6–20
for (const d of [6, 8, 10, 12, 16, 20]) {
  const m = emDims(d);
  list.push(rec('E', 'TSE-HP', 'SQ6', d, Math.round(d * 3), m.l + 8, m.sh, 6, 0, 'square', false, SRC_DIN6527));
  list.push({ ...rec('E', 'TSE-HP', 'CR6', d, Math.round(d * 3), m.l + 8, m.sh, 6, 0, 'corner', false, SRC_DIN6527), note: `R${d <= 8 ? 0.5 : d <= 12 ? 1.0 : 2.0}` });
}
// TSE-RF 황삭 칩 분할 4날 — ⌀6–20
for (const d of [6, 8, 10, 12, 16, 20]) {
  const m = emDims(d);
  list.push(rec('E', 'TSE-RF', 'SQ4', d, Math.round(d * 2.5), m.l, m.sh, 4, 0, 'rougher', false, SRC_DIN6527));
}
// TSE-HF 고이송 4날 — ⌀4–16, 짧은 날장
for (const d of [4, 6, 8, 10, 12, 16]) {
  const m = emDims(d);
  list.push({ ...rec('E', 'TSE-HF', 'HF4', d, Math.round(d * 0.8), m.l, m.sh, 4, 0, 'highfeed', false, SRC_IND), note: `등가 R${d <= 6 ? 0.75 : d <= 10 ? 1.0 : 1.5}` });
}
// TSE-LN 롱넥 2날 — 볼·스퀘어, ⌀1–6, 넥 길이 8×D
for (const d of [1, 1.5, 2, 2.5, 3, 4, 5, 6]) {
  for (const [sfx, shp] of [['B2', 'ball'], ['SQ2', 'square']] as [string, string][]) {
    list.push({ ...rec('E', 'TSE-LN', sfx, d, Math.max(1, Math.round(d * 1.2 * 10) / 10), d <= 3 ? 60 : 75, 6, 2, 0, shp, false, SRC_IND), note: `넥 길이 ${Math.round(d * 8)}mm` });
  }
}
// TSE-MC 마이크로 2날 — 스퀘어·볼, ⌀0.2–0.9 (0.1mm 단위), 생크 4mm
for (const d of range(0.2, 0.9, 0.1)) {
  for (const [sfx, shp] of [['SQ2', 'square'], ['B2', 'ball']] as [string, string][]) {
    list.push(rec('E', 'TSE-MC', sfx, d, Math.max(0.3, Math.round(d * 1.5 * 10) / 10), 45, 4, 2, 0, shp, false, SRC_IND));
  }
}
// TSE-BR 5축 코니컬 테이퍼 볼 4날 — ⌀6–12 (팁 R은 D의 약 20%)
for (const d of [6, 8, 10, 12]) {
  const m = emDims(d);
  list.push({ ...rec('E', 'TSE-BR', 'TB4', d, Math.round(d * 3), m.l + 15, m.sh, 4, 0, 'conical', false, SRC_IND), note: `팁 R${fmtW(Math.round(d * 0.2 * 2) / 2)} · 테이퍼` });
}
// TSE-CH 면취 90° 4날 — ⌀3–16
for (const d of [3, 4, 6, 8, 10, 12, 16]) {
  list.push(rec('E', 'TSE-CH', '90', d, Math.round(d * 0.6), d <= 6 ? 50 : 63, Math.max(3, d), 4, 0, 'chamfer90', false, SRC_IND));
}
// TSE-TM 나사 밀링 3날 — 미터 보통나사 M3–M16 (key의 직경 = 커터 직경)
for (const [mz, cd, pitch] of [[3, 2.3, 0.5], [4, 3.0, 0.7], [5, 3.8, 0.8], [6, 4.7, 1.0], [8, 6.3, 1.25], [10, 7.9, 1.5], [12, 9.8, 1.75], [16, 12.0, 2.0]] as [number, number, number][]) {
  list.push({ ...rec('E', 'TSE-TM', `M${mz}`, cd, Math.round(mz * 2 + pitch * 2), cd <= 6 ? 57 : 72, Math.max(6, Math.ceil(cd)), 3, 0, 'thread', cd >= 6, SRC_IND), note: `M${mz}×${pitch} · 가공 깊이 2×D` });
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

// TSR-DR 드릴 리머 일체 H7 (하공 없이 한 번에) — ⌀3.0–12.0, 0.5mm 단위
for (const d of range(3.0, 12.0, 0.5)) {
  const m = din6537(d, 3);
  list.push({ ...rec('R', 'TSR-DR', 'H7', d, m.l1, m.l, m.sh, 4, 3, 'drillreamer', true, SRC_IND), note: 'H7 · 3D' });
}


// ── 2026-12 3차 추가: 미스미·금형 전문사(MOLDINO·NS툴·유니온툴) 분류 대조 후 ──
// TSD-CB 볼트 자리 카운터보어 드릴 (하공+자리 한 번에) — M3–M12, key의 직경 = 볼트 관통 구멍
for (const [mz, hole, cb, depth] of [[3, 3.4, 6.5, 3.3], [4, 4.5, 8, 4.4], [5, 5.5, 9.5, 5.4], [6, 6.6, 11, 6.5], [8, 9.0, 14, 8.6], [10, 11.0, 17.5, 10.8], [12, 14.0, 20, 13]] as [number, number, number, number][]) {
  list.push({ ...rec('D', 'TSD-CB', `M${mz}`, hole, Math.round(depth + hole * 3), cb <= 11 ? 80 : 100, Math.ceil(cb), 2, 3, 'counterbore', false, SRC_IND), note: `M${mz} 육각구멍붙이 볼트 · 자리 ⌀${cb}×${depth}` });
}
// TSD-CS 카운터싱크 90° 3날 — ⌀6–20 (접시머리 나사 자리)
for (const d of [6, 8, 10, 12.5, 16, 20]) {
  list.push(rec('D', 'TSD-CS', '90', d, Math.round(d * 0.5), d <= 10 ? 50 : 60, d <= 10 ? 6 : 10, 3, 0, 'countersink', false, SRC_IND));
}
// TSD-CT 센터 드릴 60° (선반 센터 구멍, JIS·DIN A형) — 파일럿 ⌀1–6
for (const [d, sh] of [[1, 4], [1.6, 4], [2, 5], [2.5, 6.3], [3.15, 8], [4, 10], [5, 12.5], [6.3, 16]] as [number, number][]) {
  list.push({ ...rec('D', 'TSD-CT', '60', d, Math.round(d * 1.3 * 10) / 10, Math.round(35 + d * 5), Math.ceil(sh), 2, 0, 'center60', false, SRC_IND), note: `60° · 몸통 ⌀${sh}` });
}
// TSD-HR 반달(하프라운드) 평저 드릴 — ⌀1–12, 경사면·교차 구멍·얇은 판 진입
for (const d of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12]) {
  list.push(rec('D', 'TSD-HR', 'HR', d, Math.round(d * 3), d <= 3 ? 50 : d <= 6 ? 60 : 75, Math.max(3, Math.ceil(d)), 1, 3, 'halfround', false, SRC_IND));
}
// TSD-GD 건드릴 1날 (V홈, 내부 급유) — ⌀2–12, 20D·40D
for (const d of [2, 2.5, 3, 4, 5, 6, 8, 10, 12]) {
  for (const xd of [20, 40]) {
    list.push({ ...rec('D', 'TSD-GD', `${xd}DC`, d, Math.round(d * xd), Math.round(d * xd + 60), d <= 6 ? 10 : 16, 1, xd, 'gundrill', true, SRC_IND), note: '건드릴 머신·고압 급유(≥40bar) 필요' });
  }
}

// TSE-KW 키홈 엔드밀 2날 (폭 공차 e8) — ⌀2–20
for (const d of [2, 3, 4, 5, 6, 8, 10, 12, 14, 16, 18, 20]) {
  const m = emDims(d);
  list.push({ ...rec('E', 'TSE-KW', 'E8', d, Math.round(d * 1.5), m.l, m.sh, 2, 0, 'keyway', false, SRC_IND), note: '폭 공차 e8 · 키홈 한 번에' });
}
// TSE-TP 테이퍼 엔드밀 (금형 구배) — 한쪽 1°·2°·3°, 선단 ⌀1–6
for (const d of [1, 2, 3, 4, 6]) {
  for (const a of [1, 2, 3]) {
    list.push({ ...rec('E', 'TSE-TP', `T${a}`, d, Math.round(10 + d * 3), 75, Math.max(6, Math.ceil(d + 2)), d <= 2 ? 2 : 3, 0, 'taper', false, SRC_IND), note: `한쪽 구배 ${a}° · 금형 빼기 구배` });
  }
}
// TSE-EG 각인(인그레이빙) 1날 — 30°·60°, key의 직경 = 생크 직경
for (const sh of [3, 4, 6]) {
  for (const a of [30, 60]) {
    list.push({ ...rec('E', 'TSE-EG', `${a}`, sh, Math.round(sh * 1.2), sh <= 4 ? 40 : 50, sh, 1, 0, 'engraving', false, SRC_IND), note: `날끝 ${a}° · 선단 폭 0.1` });
  }
}
// TSE-TS T홈 커터 (공작기계 T홈 규격) — 볼트 M6–M20, key의 직경 = 커터 외경
for (const [mz, dd, w] of [[6, 12.5, 6], [8, 16, 8], [10, 18, 8], [12, 21, 9], [16, 28, 12], [20, 36, 16]] as [number, number, number][]) {
  list.push({ ...rec('E', 'TSE-TS', 'TS', dd, w, dd <= 21 ? 70 : 90, dd <= 18 ? 10 : 16, 6, 0, 'tslot', false, SRC_IND), note: `M${mz} T홈 · 날폭 ${w}` });
}
// TSE-KS 키시트(우드러프·측면 홈) 커터 — 외경 ⌀6–32
for (const [dd, w] of [[6, 1], [8, 1.5], [10, 2], [12, 2], [16, 3], [20, 3], [25, 4], [32, 5]] as [number, number][]) {
  list.push({ ...rec('E', 'TSE-KS', 'KS', dd, w, dd <= 12 ? 57 : 75, dd <= 12 ? 6 : 10, dd <= 12 ? 6 : 8, 0, 'keyseat', false, SRC_IND), note: `날폭 ${w} · 측면 홈·언더컷` });
}
// TSE-DV 도브테일 커터 45°·60° — 외경 ⌀6–25
for (const dd of [6, 10, 12, 16, 20, 25]) {
  for (const a of [45, 60]) {
    list.push({ ...rec('E', 'TSE-DV', `${a}`, dd, Math.round(dd * 0.35 * 10) / 10, dd <= 12 ? 57 : 75, dd <= 12 ? 6 : 12, dd <= 12 ? 6 : 8, 0, 'dovetail', false, SRC_IND), note: `${a}° 더브테일 홈` });
  }
}
// TSE-UC 언더컷(롤리팝) 볼 4날 — 구 ⌀3–12 (270° 날)
for (const d of [3, 4, 5, 6, 8, 10, 12]) {
  list.push({ ...rec('E', 'TSE-UC', 'UC', d, d, d <= 6 ? 60 : 75, Math.max(6, Math.ceil(d * 0.8)), 4, 0, 'lollipop', false, SRC_IND), note: '270° 구형 날 · 뒷면·언더컷 가공' });
}
// TSE-RD 코너 라운딩(볼록 R) 4날 — key의 직경 = 모서리 R
for (const r of [0.5, 1, 1.5, 2, 2.5, 3, 4, 5]) {
  list.push({ ...rec('E', 'TSE-RD', 'RD', r, Math.round(r * 2 * 10) / 10, r <= 2 ? 57 : 75, r <= 2 ? 6 : r <= 3 ? 8 : 12, 4, 0, 'cornerround', false, SRC_IND), note: `모서리 R${fmtW(r)} 라운딩` });
}
// TSE-DM 드릴밀 90° 4날 — 센터·모따기·측면 가공 겸용, ⌀3–16
for (const d of [3, 4, 6, 8, 10, 12, 16]) {
  const m = emDims(d);
  list.push({ ...rec('E', 'TSE-DM', 'DM', d, Math.round(d * 2), m.l, m.sh, 4, 0, 'drillmill', false, SRC_IND), note: '선단 90° · 구멍 진입·면취·측면 겸용' });
}
// TSE-SF 수지·비철 1날 엔드밀 (경면, 칩 포켓 큼) — ⌀2–12
for (const d of [2, 3, 4, 5, 6, 8, 10, 12]) {
  const m = emDims(d);
  list.push({ ...rec('E', 'TSE-SF', 'F1', d, Math.round(d * 2.5), m.l, m.sh, 1, 0, 'singleflute', false, SRC_IND), note: '아크릴·PC·POM·알루미늄 박판' });
}

// TSR-BB 소경 보링바 (선반·머시닝 정삭 내경) — 최소 가공경 ⌀1–6
for (const d of [1, 1.5, 2, 2.5, 3, 4, 5, 6]) {
  list.push({ ...rec('R', 'TSR-BB', 'BB', d, Math.round(d * 4), 50, d <= 3 ? 4 : 6, 1, 4, 'borer', d >= 3, SRC_IND), note: `최소 가공경 ⌀${fmtW(d)} · 돌출 4×D` });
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
  'TSD-G': { name: '범용 초경 드릴', use: '탄소강·합금강·주철 일반 구멍. 3D·5D 일반/오일홀(C), 8D·12D 오일홀', groups: 'P·K·M' },
  'TSD-HF': { name: '고이송 3날 오일홀 드릴', use: '양산 사이클 단축 (자동차 부품 등)', groups: 'P·K' },
  'TSD-AL': { name: '비철 고나선 드릴', use: '알루미늄·동합금, 칩 배출 우선', groups: 'N' },
  'TSD-DH': { name: '깊은구멍 MQL 드릴', use: '10D~30D 심공, 내부 급유', groups: 'P·K·M' },
  'TSD-C': { name: '센터·NC 스팟 드릴 90°', use: '구멍 위치 잡기·모따기', groups: 'P·M·K·N·H' },
  'TSD-PR': { name: '정밀 더블마진 드릴', use: '진원도·직진도 요구 구멍', groups: 'P·M·K' },
  'TSE-G': { name: '범용 엔드밀 4날', use: '탄소강·합금강 일반 가공', groups: 'P·K' },
  'TSE-S': { name: 'SUS용 엔드밀', use: '스테인리스 — 구성인선 억제', groups: 'M' },
  'TSE-H': { name: '고경도 엔드밀', use: '열처리 금형강(HRC 45~65) — 스퀘어·볼·코너R', groups: 'H·P' },
  'TSE-NT': { name: '내열합금 엔드밀', use: '인코넬·티타늄', groups: 'S' },
  'TSE-AL': { name: '알루미늄 엔드밀 3날', use: '비철 고속 가공', groups: 'N' },
  'TSR-ST': { name: '스트레이트 리머 H7', use: '관통 구멍 마무리', groups: 'P·K·N' },
  'TSR-HX': { name: '헬리컬 리머 H7', use: '막힌 구멍·칩 배출 중요', groups: 'P·M·K' },
  // ── 2026-12 세계 제조사 라인업 대조 후 추가 ──
  'TSD-SU': { name: '스테인리스 전용 오일홀 드릴', use: 'SUS304·316 — 가공경화·구성인선 억제, 3D·5D', groups: 'M' },
  'TSD-NT': { name: '내열합금·티타늄 드릴', use: '인코넬·Ti-6Al-4V — 저속·내부 급유, 3D·5D', groups: 'S' },
  'TSD-HD': { name: '고경도강 드릴', use: '열처리강 HRC 50~65 구멍, 3D', groups: 'H' },
  'TSD-FB': { name: '평저(180°) 드릴', use: '바닥 평면 구멍·경사면·카운터보어 한 번에, 2D·3D', groups: 'P·M·K·N' },
  'TSD-MC': { name: '마이크로 드릴', use: '⌀0.5~2.9 소경 구멍, 5D·10D·20D(오일홀)', groups: 'P·M·K·N·S' },
  'TSD-ST': { name: '탭 하공 스텝 드릴', use: 'M3~M16 탭 하공 + 90° 면취 한 번에', groups: 'P·M·K·N' },
  'TSE-HP': { name: '다이내믹 가공 6날 엔드밀', use: '트로코이달·고효율 측면 가공, 가변 리드로 떨림 억제', groups: 'P·M·K·S' },
  'TSE-RF': { name: '황삭 칩 분할 엔드밀', use: '대량 절삭 황삭 — 칩 잘게, 부하 감소', groups: 'P·M·K' },
  'TSE-HF': { name: '고이송 엔드밀', use: '얕은 절입·초고이송 면 황삭, 금형 포켓', groups: 'P·H·S' },
  'TSE-LN': { name: '롱넥 엔드밀', use: '깊은 리브·좁은 포켓, 볼·스퀘어 ⌀1~6', groups: 'P·H' },
  'TSE-MC': { name: '마이크로 엔드밀', use: '⌀0.2~0.9 미세 가공 (의료·전자·금형 디테일)', groups: 'P·H·N' },
  'TSE-BR': { name: '5축 코니컬 테이퍼 볼 엔드밀', use: '임펠러·블레이드·금형 벽 5축 정삭', groups: 'P·S·N' },
  'TSE-CH': { name: '면취 엔드밀 90°', use: '모따기·디버링·스팟', groups: 'P·M·K·N·H' },
  'TSE-TM': { name: '나사 밀링 커터', use: 'M3~M16 내경 나사 — 탭 파손 우려·고경도·대형 부품', groups: 'P·M·K·S·H' },
  'TSR-DR': { name: '드릴 리머', use: '하공 없이 H7 구멍 한 번에 (⌀3~12, 3D)', groups: 'P·K·N' },
  // ── 2026-12 3차: 미스미·금형 전문사 분류 대조 후 추가 ──
  'TSD-CB': { name: '볼트 자리 카운터보어 드릴', use: 'M3~M12 볼트 관통 구멍 + 머리 자리 한 번에', groups: 'P·M·K·N' },
  'TSD-CS': { name: '카운터싱크 90° 3날', use: '접시머리 나사 자리·면취', groups: 'P·M·K·N' },
  'TSD-CT': { name: '센터 드릴 60°', use: '선반 센터 구멍 (JIS·DIN A형)', groups: 'P·M·K·N' },
  'TSD-HR': { name: '반달(하프라운드) 평저 드릴', use: '경사면·곡면 진입, 교차 구멍, 얇은 판 — ⌀1~12', groups: 'P·M·K·N·H' },
  'TSD-GD': { name: '건드릴', use: '⌀2~12 초심공 20D·40D — 건드릴 머신·고압 급유', groups: 'P·M·K·N' },
  'TSE-KW': { name: '키홈 엔드밀 2날', use: '축 키홈을 폭 공차(e8)로 한 번에', groups: 'P·M·K' },
  'TSE-TP': { name: '테이퍼 엔드밀', use: '금형 빼기 구배 1°·2°·3° 벽·리브', groups: 'P·H' },
  'TSE-EG': { name: '각인(인그레이빙) 커터', use: '문자·눈금·로고 각인 30°·60°', groups: 'P·M·K·N' },
  'TSE-TS': { name: 'T홈 커터', use: '공작기계 테이블식 T홈 M6~M20', groups: 'P·K' },
  'TSE-KS': { name: '키시트·측면 홈 커터', use: '우드러프 키 홈·O링 홈·언더컷', groups: 'P·M·K·N' },
  'TSE-DV': { name: '도브테일 커터', use: '45°·60° 더브테일 홈·슬라이드 안내면', groups: 'P·K·N' },
  'TSE-UC': { name: '언더컷(롤리팝) 커터', use: '구형 날로 뒷면·언더컷·5축 가공', groups: 'P·M·K·N' },
  'TSE-RD': { name: '코너 라운딩 커터', use: '모서리 볼록 R0.5~R5 라운딩', groups: 'P·M·K·N' },
  'TSE-DM': { name: '드릴밀 90°', use: '센터·구멍 진입·면취·측면 한 공구로', groups: 'P·M·K·N' },
  'TSE-SF': { name: '수지·비철 1날 엔드밀', use: '아크릴·PC·POM 경면, 알루미늄 박판', groups: 'N' },
  'TSR-BB': { name: '소경 보링바', use: '⌀1~6 내경 정삭 (리머 없는 치수·공차)', groups: 'P·M·K·N·H' },
};
