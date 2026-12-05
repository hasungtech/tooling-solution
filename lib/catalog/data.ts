// Tooling Solution 공구 카탈로그 — «통합 사이즈표»: 시리즈 × 직경 × 길이 × 형상을 생성한다.
//
// 2026-12-05 4차 — 세계 제조사·유통사(중국 메이저 포함) 표준 사이즈 범위의 합집합으로 확장했다.
//   사이즈 범위 근거(각 사 공개 자료, 2026-12 조사 — 코드 주석에만 남기고 고객 화면에는 타사 상표를 쓰지 않는다):
//   · 범용 초경 드릴 ⌀0.1~20, 0.1mm 간격(Seco·Kennametal GOdrill 1~20·Kyocera KDA 0.1 간격), 8·12×D 오일홀(Hoffmann GARANT)
//   · 마이크로 드릴 ⌀0.10~3.00, 0.01mm 간격(Tungaloy GigaMiniDrill·Mikron CrazyDrill), 깊이 30×D까지, ⌀0.03~(Sumitomo MDUP)
//   · PCB 드릴 ⌀0.1~6.5·라우터 ⌀0.1~3.175, 생크 3.175(深圳金洲精工·广东鼎泰高科)
//   · 심공 드릴 50×D까지(Kennametal KenDrill HPR 3~50×D)
//   · 정밀 리머 1/100mm 간격 ⌀0.30~20.05(OSG CRM 0.3~13.05·1,276종, Ceratizit 3~20, Hoffmann 0.60~)
//   · 엔드밀 ⌀1~32(Seco VHM 1~32), 인치 1/32~1"(MSC·McMaster·Harvey)
//   · 직선날 드릴·3날 드릴·센터 드릴·탭·나사 밀(株洲钻石 ZCC-CT 整体硬质合金 분류), 버니싱 드릴(MISUMI), 압축 라우터(MSC·McMaster·Amana)
//
// 모두 verified:false — 생산 파트너(유림툴스) 확정 도면이 들어오면 해당 구간을 true로 바꾼다.
// 단가·재고·납기는 두지 않는다.

import type { Family, SpecRecord } from './types';

/** 직경 표기 — 8 → '08.0', 8.5 → '08.5', 6.35 → '06.35' (0.01mm 단위 사이즈는 소수 둘째 자리까지) */
export function fmtD(d: number): string {
  const two = Math.abs(d * 10 - Math.round(d * 10)) > 1e-6;
  return two ? d.toFixed(2).padStart(5, '0') : d.toFixed(1).padStart(4, '0');
}
/** 유효장 표기 (호환용 이름) */
export function fmtW(w: number): string {
  return Number.isInteger(w) ? String(w) : String(+w.toFixed(2));
}

const r2 = (x: number) => Math.round(x * 100) / 100;
const range = (a: number, b: number, step: number) => {
  const out: number[] = [];
  const n = Math.round((b - a) / step);
  for (let i = 0; i <= n; i++) out.push(r2(a + i * step));
  return out;
};
const uniq = (xs: number[]) => [...new Set(xs.map(r2))].sort((a, b) => a - b);

// ── 인치 사이즈 ─────────────────────────────────────────
const IN = 25.4;
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const frac = (n: number, den: number) => {
  const whole = Math.floor(n / den), rest = n % den;
  if (!rest) return `${whole}"`;
  const g = gcd(rest, den);
  return `${whole ? whole + '-' : ''}${rest / g}/${den / g}"`;
};
/** 분수 인치 — n/64 */
const FRAC64 = (from: number, to: number) => range(from, to, 1).map(n => ({ mm: r2((n / 64) * IN), label: frac(n, 64) }));
/** 번호 드릴(와이어 게이지) #1~#80 — inch */
const NUMBER_DRILL: number[] = [
  .2280, .2210, .2130, .2090, .2055, .2040, .2010, .1990, .1960, .1935, .1910, .1890, .1850, .1820, .1800, .1770, .1730, .1695, .1660, .1610,
  .1590, .1570, .1540, .1520, .1495, .1470, .1440, .1405, .1360, .1285, .1200, .1160, .1130, .1110, .1100, .1065, .1040, .1015, .0995, .0980,
  .0960, .0935, .0890, .0860, .0820, .0810, .0785, .0760, .0730, .0700, .0670, .0635, .0595, .0550, .0520, .0465, .0430, .0420, .0410, .0400,
  .0390, .0380, .0370, .0360, .0350, .0330, .0320, .0310, .0292, .0280, .0260, .0250, .0240, .0225, .0210, .0200, .0180, .0160, .0145, .0135,
];
const NUMBERS = NUMBER_DRILL.map((v, i) => ({ mm: r2(v * IN), label: `#${i + 1}` }));
/** 문자 드릴 A~Z — inch */
const LETTER_DRILL: number[] = [.234, .238, .242, .246, .250, .257, .261, .266, .272, .277, .281, .290, .295, .302, .316, .323, .332, .339, .348, .358, .368, .377, .386, .397, .404, .413];
const LETTERS = LETTER_DRILL.map((v, i) => ({ mm: r2(v * IN), label: String.fromCharCode(65 + i) }));
/** 인치 드릴 전체(분수 1/64 간격 + 번호 + 문자) — mm 범위로 거른다 */
const inchDrills = (minMm: number, maxMm: number) => {
  const all = [...FRAC64(1, 64), ...NUMBERS, ...LETTERS].filter(x => x.mm >= minMm - 1e-9 && x.mm <= maxMm + 1e-9);
  const m = new Map<number, string>();
  for (const x of all) m.set(x.mm, m.has(x.mm) ? `${m.get(x.mm)} · ${x.label}` : x.label);
  return [...m.entries()].sort((a, b) => a[0] - b[0]).map(([mm, label]) => ({ mm, label }));
};
/** 인치 엔드밀 표준 직경 1/32~1-1/4" */
const EM_INCH = [2, 3, 4, 5, 6, 7, 8, 10, 12, 14, 16, 18, 20, 22, 24, 28, 32, 36, 40, 48, 56, 64, 80].map(n => ({ mm: r2((n / 64) * IN), label: frac(n, 64) }));

// ── 치수 함수 ───────────────────────────────────────────
// DIN 6537 K (3×D) · L (5×D) 구간: [D 상한, L1(3D), L(3D), L1(5D), L(5D), 생크]
const DIN6537: [number, number, number, number, number, number][] = [
  [1.5, 9, 40, 12, 45, 3], [2.0, 12, 45, 16, 50, 3], [2.95, 16, 50, 20, 55, 4],
  [3.75, 20, 62, 28, 66, 6], [4.75, 24, 66, 36, 74, 6], [6.0, 28, 66, 44, 82, 6], [7.0, 34, 79, 53, 91, 8], [8.0, 41, 79, 53, 91, 8],
  [10.0, 47, 89, 61, 103, 10], [12.0, 55, 102, 71, 118, 12], [14.0, 60, 107, 77, 124, 14], [16.0, 65, 115, 83, 133, 16],
  [18.0, 73, 123, 93, 143, 18], [20.0, 79, 131, 101, 153, 20], [25.0, 92, 150, 120, 180, 25],
];
const din6537 = (d: number, xd: number) => {
  const row = DIN6537.find(r => d <= r[0] + 1e-9) ?? DIN6537[DIN6537.length - 1];
  return xd <= 3 ? { l1: row[1], l: row[2], sh: row[5] } : { l1: row[3], l: row[4], sh: row[5] };
};
/** 8×D 이상 오일홀 드릴 — 홈 길이 = D×(xd+1.5) */
const deep = (d: number, xd: number) => {
  const l1 = Math.round(d * xd + d * 1.5);
  const sh = d <= 3 ? 3 : d <= 6 ? 6 : d <= 8 ? 8 : d <= 10 ? 10 : d <= 12 ? 12 : d <= 14 ? 14 : d <= 16 ? 16 : d <= 18 ? 18 : 20;
  return { l1, l: Math.round(l1 + 36 + sh * 0.5), sh };
};
/** 엔드밀 DIN 6527 K(보통) · L(롱) */
const emDims = (d: number, long = false) => {
  const sh = d <= 3 ? (d < 1 ? 4 : d <= 2 ? 4 : 6) : d <= 6 ? 6 : d <= 8 ? 8 : d <= 10 ? 10 : d <= 12 ? 12 : d <= 14 ? 14 : d <= 16 ? 16 : d <= 18 ? 18 : d <= 20 ? 20 : d <= 25 ? 25 : 32;
  const lr = d <= 3 ? 50 : d <= 6 ? 57 : d <= 8 ? 63 : d <= 10 ? 72 : d <= 12 ? 83 : d <= 16 ? 92 : d <= 20 ? 104 : d <= 25 ? 121 : 133;
  return long
    ? { l1: Math.max(4, Math.round(d * 4)), l: lr + Math.round(Math.max(18, d * 2.2)), sh }
    : { l1: Math.max(3, Math.round(d * 2.5)), l: lr, sh };
};
/** 코너 R 목록 — D의 1/4 이하 */
const R_LIST = [0.02, 0.05, 0.1, 0.2, 0.3, 0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6];
const radiiFor = (d: number, min = 0.1) => R_LIST.filter(r => r >= min && r <= d / 4 + 1e-9);
/** R 코드 — 0.5 → 'R050', 1 → 'R100', 0.05 → 'R005' */
const rCode = (r: number) => `R${String(Math.round(r * 100)).padStart(3, '0')}`;

const SRC_DIN6537 = 'DIN 6537 기준 참고치';
const SRC_DIN6527 = 'DIN 6527 기준 참고치';
const SRC_IND = '업계 통용 치수 참고치';
const SRC_WORLD = '세계 표준 사이즈 범위 통합 참고치';
const SRC_INCH = '인치 표준 사이즈(ANSI) 참고치';

const rec = (
  family: Family, std: string, suffix: string, d: number, l1: number, l: number, sh: number,
  flutes: number, xd: number, shape: string, coolant: boolean, source: string,
): SpecRecord => {
  const key = `${std}-${suffix ? suffix + '-' : ''}${fmtD(d)}`;
  return { key, std, family, no: key, id_mm: d, w_mm: l1, l_mm: l, d_mm: sh, flutes, xd, shape, coolant, source, verified: false };
};

const list: SpecRecord[] = [];
const push = (r: SpecRecord, note?: string) => list.push(note ? { ...r, note } : r);

// 미터 0.1mm 간격 범위 (+ 20 초과는 0.5mm 간격)
const MM01 = (a: number, b: number) => uniq([...range(a, Math.min(b, 20), 0.1), ...(b > 20 ? range(20.5, b, 0.5) : [])]);

// ════════════════════════ 드릴 ════════════════════════
// TSD-G 범용 2날 — 3D·5D 일반/오일홀(C) ⌀1.0–25.0 (20까지 0.1mm), 8D·12D 오일홀 ⌀2.0–20.0
for (const d of MM01(1.0, 25.0)) {
  for (const xd of [3, 5]) {
    const m = din6537(d, xd);
    push(rec('D', 'TSD-G', `${xd}D`, d, m.l1, m.l, m.sh, 2, xd, 'point', false, SRC_DIN6537));
    if (d >= 1.5) push(rec('D', 'TSD-G', `${xd}DC`, d, m.l1, m.l, m.sh, 2, xd, 'point', true, SRC_DIN6537));
  }
}
for (const d of MM01(2.0, 20.0)) {
  for (const xd of [8, 12]) {
    const m = deep(d, xd);
    push(rec('D', 'TSD-G', `${xd}DC`, d, m.l1, m.l, m.sh, 2, xd, 'point', true, SRC_WORLD));
  }
}
// TSD-G 인치 — 분수(1/64)·번호(#1~#60)·문자(A~Z), 3D·5D 일반/오일홀
for (const x of inchDrills(1.0, 25.4)) {
  for (const xd of [3, 5]) {
    const m = din6537(x.mm, xd);
    push(rec('D', 'TSD-G', `${xd}DI`, x.mm, m.l1, m.l, m.sh, 2, xd, 'point', false, SRC_INCH), x.label);
    if (x.mm >= 1.5) push(rec('D', 'TSD-G', `${xd}DCI`, x.mm, m.l1, m.l, m.sh, 2, xd, 'point', true, SRC_INCH), x.label);
  }
}
// TSD-HF 고이송 3날 오일홀 3D·5D — ⌀3.0–20.0, 0.1mm
for (const d of MM01(3.0, 20.0)) {
  for (const xd of [3, 5]) {
    const m = din6537(d, xd);
    push(rec('D', 'TSD-HF', `${xd}DC`, d, m.l1, m.l, m.sh, 3, xd, 'point', true, SRC_DIN6537));
  }
}
// TSD-AL 비철 고나선 3D·5D 일반 + 8D 오일홀 — ⌀1.0–20.0, 0.1mm
for (const d of MM01(1.0, 20.0)) {
  for (const xd of [3, 5]) {
    const m = din6537(d, xd);
    push(rec('D', 'TSD-AL', `${xd}D`, d, m.l1, m.l, m.sh, 2, xd, 'point', false, SRC_DIN6537));
  }
  if (d >= 2) { const m = deep(d, 8); push(rec('D', 'TSD-AL', '8DC', d, m.l1, m.l, m.sh, 2, 8, 'point', true, SRC_WORLD)); }
}
// TSD-SF 직선날(스트레이트 플루트) 오일홀 3D·5D — 주철·알루미늄·황동 단칩재, ⌀2.0–20.0, 0.1mm
for (const d of MM01(2.0, 20.0)) {
  for (const xd of [3, 5]) {
    const m = din6537(d, xd);
    push(rec('D', 'TSD-SF', `${xd}DC`, d, m.l1, m.l, m.sh, 2, xd, 'straightflute', true, SRC_WORLD));
  }
}
// TSD-DH 심공 오일홀 — 10·15·20D ⌀2.0–16.0, 25·30·40·50D ⌀2.0–12.0 (0.1mm)
for (const d of MM01(2.0, 16.0)) {
  for (const xd of [10, 15, 20]) { const m = deep(d, xd); push(rec('D', 'TSD-DH', `${xd}DC`, d, m.l1, m.l, m.sh, 2, xd, 'point', true, SRC_WORLD)); }
  if (d <= 12) for (const xd of [25, 30, 40, 50]) { const m = deep(d, xd); push(rec('D', 'TSD-DH', `${xd}DC`, d, m.l1, m.l, m.sh, 2, xd, 'point', true, SRC_WORLD)); }
}
// TSD-C NC 스팟 드릴 90°·120° — ⌀1–20
for (const d of [1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20]) {
  for (const a of [90, 120]) {
    push(rec('D', 'TSD-C', `${a}`, d, Math.round(d * 1.5), d <= 3 ? 38 : d <= 6 ? 50 : d <= 10 ? 63 : 75, Math.max(3, d), 2, 0, a === 90 ? 'spot90' : 'spot120', false, SRC_IND));
  }
}
// TSD-PR 정밀 더블마진 오일홀 3D·5D — ⌀3.0–20.0, 0.1mm
for (const d of MM01(3.0, 20.0)) {
  for (const xd of [3, 5]) { const m = din6537(d, xd); push(rec('D', 'TSD-PR', `${xd}DC`, d, m.l1, m.l, m.sh, 2, xd, 'point', true, SRC_DIN6537)); }
}
// TSD-SU 스테인리스 · TSD-NT 내열합금·티타늄 — 오일홀 3D·5D·8D, ⌀1.0–20.0 (⌀1.5 미만은 일반)
for (const std of ['TSD-SU', 'TSD-NT']) {
  for (const d of MM01(1.0, 20.0)) {
    for (const xd of [3, 5]) {
      const m = din6537(d, xd);
      push(rec('D', std, d >= 1.5 ? `${xd}DC` : `${xd}D`, d, m.l1, m.l, m.sh, 2, xd, 'point', d >= 1.5, SRC_DIN6537));
    }
    if (d >= 2) { const m = deep(d, 8); push(rec('D', std, '8DC', d, m.l1, m.l, m.sh, 2, 8, 'point', true, SRC_WORLD)); }
  }
}
// TSD-HD 고경도강(HRC 50–70) 3D·5D — ⌀1.0–16.0, 0.1mm
for (const d of MM01(1.0, 16.0)) {
  for (const xd of [3, 5]) { const m = din6537(d, xd); push(rec('D', 'TSD-HD', `${xd}D`, d, m.l1, m.l, m.sh, 2, xd, 'point', false, SRC_DIN6537)); }
}
// TSD-FB 평저(180°) — 2D ⌀0.5–20.0 / 3D 오일홀 ⌀3.0–20.0, 0.1mm
for (const d of MM01(0.5, 20.0)) {
  const m = din6537(d, 3);
  push(rec('D', 'TSD-FB', '2D', d, Math.round(d * 2 + 4), m.l, m.sh, 2, 2, 'flat180', false, SRC_WORLD));
  if (d >= 3) push(rec('D', 'TSD-FB', '3DC', d, m.l1, m.l, m.sh, 2, 3, 'flat180', true, SRC_DIN6537));
}
// TSD-MC 마이크로 — ⌀0.10–2.99 0.01mm 간격 × 3·5·8·10·15·20·30D (⌀1.0 이상 10D↑ 오일홀), 초소경 ⌀0.03–0.09 3D, 생크 3mm
for (const d of range(0.03, 0.09, 0.01)) push(rec('D', 'TSD-MC', '3D', d, r2(Math.max(0.1, d * 3)), 38, 3, 2, 3, 'point', false, SRC_WORLD));
for (const d of range(0.10, 2.99, 0.01)) {
  for (const xd of [3, 5, 8, 10, 15, 20, 30]) {
    const c = xd >= 10 && d >= 1.0;
    const l1 = r2(d * (xd + 1.5));
    push(rec('D', 'TSD-MC', `${xd}D${c ? 'C' : ''}`, d, l1, xd <= 8 ? 38 : xd <= 15 ? 50 : 70, 3, 2, xd, 'point', c, SRC_WORLD));
  }
}
// TSD-MC 인치 번호 드릴 #61~#80 · 분수 1/64~3/64 (5D)
for (const x of inchDrills(0.3, 0.999)) push(rec('D', 'TSD-MC', '5DI', x.mm, r2(x.mm * 6.5), 38, 3, 2, 5, 'point', false, SRC_INCH), x.label);
// TSD-PC PCB 드릴(언더컷 생크 3.175) — ⌀0.10–6.50, 0.05mm
for (const d of range(0.10, 6.50, 0.05)) push(rec('D', 'TSD-PC', 'PC', d, r2(Math.min(12, Math.max(1.5, d * 7))), 38.1, 3.175, 2, 0, 'pcbdrill', false, SRC_WORLD), '생크 3.175(1/8") · 인쇄회로기판·FR-4');

// ── 나사 기준표 ──
type Th = { code: string; label: string; major: number; pitch: string; tap: number };
const METRIC: Th[] = ([
  ['M1P6', 'M1.6', 1.6, 0.35, 1.25], ['M2', 'M2', 2, 0.4, 1.6], ['M2P5', 'M2.5', 2.5, 0.45, 2.05], ['M3', 'M3', 3, 0.5, 2.5], ['M3P5', 'M3.5', 3.5, 0.6, 2.9],
  ['M4', 'M4', 4, 0.7, 3.3], ['M5', 'M5', 5, 0.8, 4.2], ['M6', 'M6', 6, 1.0, 5.0], ['M8', 'M8', 8, 1.25, 6.8], ['M10', 'M10', 10, 1.5, 8.5],
  ['M12', 'M12', 12, 1.75, 10.2], ['M14', 'M14', 14, 2.0, 12.0], ['M16', 'M16', 16, 2.0, 14.0], ['M18', 'M18', 18, 2.5, 15.5], ['M20', 'M20', 20, 2.5, 17.5],
  ['M22', 'M22', 22, 2.5, 19.5], ['M24', 'M24', 24, 3.0, 21.0],
] as [string, string, number, number, number][]).map(([code, label, major, p, tap]) => ({ code, label, major, pitch: `×${p}`, tap }));
const METRIC_FINE: Th[] = ([
  [8, 1.0, 7.0], [10, 1.25, 8.8], [12, 1.5, 10.5], [14, 1.5, 12.5], [16, 1.5, 14.5], [18, 1.5, 16.5], [20, 1.5, 18.5], [22, 1.5, 20.5], [24, 2.0, 22.0],
] as [number, number, number][]).map(([m, p, tap]) => ({ code: `MF${m}`, label: `M${m}×${p}`, major: m, pitch: `×${p}`, tap }));
const UNIFIED: Th[] = ([
  ['UC11', '#4-40 UNC', 2.84, 2.26], ['UF11', '#4-48 UNF', 2.84, 2.37], ['UC13', '#6-32 UNC', 3.51, 2.71], ['UF13', '#6-40 UNF', 3.51, 2.87],
  ['UC16', '#8-32 UNC', 4.17, 3.45], ['UF16', '#8-36 UNF', 4.17, 3.45], ['UC19', '#10-24 UNC', 4.83, 3.80], ['UF19', '#10-32 UNF', 4.83, 4.04],
  ['UC25', '1/4-20 UNC', 6.35, 5.11], ['UF25', '1/4-28 UNF', 6.35, 5.41], ['UC31', '5/16-18 UNC', 7.94, 6.53], ['UF31', '5/16-24 UNF', 7.94, 6.91],
  ['UC38', '3/8-16 UNC', 9.53, 7.94], ['UF38', '3/8-24 UNF', 9.53, 8.43], ['UC44', '7/16-14 UNC', 11.11, 9.35], ['UF44', '7/16-20 UNF', 11.11, 9.92],
  ['UC50', '1/2-13 UNC', 12.7, 10.72], ['UF50', '1/2-20 UNF', 12.7, 11.51], ['UC63', '5/8-11 UNC', 15.88, 13.49], ['UF63', '5/8-18 UNF', 15.88, 14.68],
  ['UC75', '3/4-10 UNC', 19.05, 16.67], ['UF75', '3/4-16 UNF', 19.05, 17.46],
] as [string, string, number, number][]).map(([code, label, major, tap]) => ({ code, label, major, pitch: '', tap }));
const ALL_THREADS = [...METRIC, ...METRIC_FINE, ...UNIFIED];

// TSD-ST 탭 하공 + 90° 면취 스텝 드릴 — 미터 보통·가는나사, 유니파이 UNC·UNF (key의 직경 = 하공 직경)
for (const t of ALL_THREADS) {
  if (t.major < 2) continue;
  const m = din6537(t.major, 3);
  push(rec('D', 'TSD-ST', t.code, t.tap, Math.round(t.tap * 3 + 4), m.l + 4, Math.max(4, Math.ceil(t.major)), 2, 3, 'step', t.major >= 6, SRC_IND), `${t.label} 탭 하공 ⌀${t.tap} + 90° 면취`);
}
// TSD-CB 볼트 자리 카운터보어 드릴 — 육각구멍붙이 볼트 M2–M24 (key의 직경 = 볼트 관통 구멍)
for (const [code, lb, hole, cb, depth] of [['M2', 'M2', 2.4, 4.3, 2.3], ['M2P5', 'M2.5', 2.9, 5, 2.8], ['M3', 'M3', 3.4, 6.5, 3.3], ['M4', 'M4', 4.5, 8, 4.4], ['M5', 'M5', 5.5, 9.5, 5.4], ['M6', 'M6', 6.6, 11, 6.5], ['M8', 'M8', 9, 14, 8.6], ['M10', 'M10', 11, 17.5, 10.8], ['M12', 'M12', 14, 20, 13], ['M14', 'M14', 16, 23, 15.2], ['M16', 'M16', 18, 26, 17.5], ['M20', 'M20', 22, 32, 21.5], ['M24', 'M24', 26, 39, 25.5]] as [string, string, number, number, number][]) {
  push(rec('D', 'TSD-CB', code, hole, Math.round(depth + hole * 3), cb <= 11 ? 80 : cb <= 20 ? 100 : 125, Math.ceil(cb), 2, 3, 'counterbore', hole >= 6, SRC_IND), `${lb} 육각구멍붙이 볼트 · 자리 ⌀${cb}×${depth}`);
}
// TSD-CS 카운터싱크 3날 — 90°(미터 접시머리)·82°(인치)·60°·120°, ⌀3–25
for (const d of [3, 4, 5, 6, 6.3, 8, 10, 10.4, 12.4, 12.5, 16, 16.5, 20, 20.5, 25]) {
  for (const a of [90, 82, 60, 120]) push(rec('D', 'TSD-CS', `${a}`, d, Math.round(d * 0.5), d <= 10.4 ? 50 : d <= 16.5 ? 60 : 70, d <= 10.4 ? 6 : d <= 16.5 ? 10 : 12, 3, 0, 'countersink', false, SRC_WORLD), `${a}° 접시자리`);
}
// TSD-CT 센터 드릴 60° (DIN 333 A형) — 파일럿 ⌀0.5–10
for (const [d, sh] of [[0.5, 3.15], [0.8, 3.15], [1, 3.15], [1.25, 3.15], [1.6, 4], [2, 5], [2.5, 6.3], [3.15, 8], [4, 10], [5, 12.5], [6.3, 16], [8, 20], [10, 25]] as [number, number][]) {
  push(rec('D', 'TSD-CT', '60', d, r2(d * 1.3), Math.round(25 + d * 6), Math.ceil(sh), 2, 0, 'center60', false, SRC_IND), `60° · 몸통 ⌀${sh}`);
}
// TSD-HR 반달(하프라운드) 평저 — ⌀0.3–3.0(0.05mm) · ⌀3.1–12.0(0.1mm)
for (const d of uniq([...range(0.3, 3.0, 0.05), ...range(3.1, 12.0, 0.1)])) {
  push(rec('D', 'TSD-HR', 'HR', d, r2(Math.max(1, d * 3)), d <= 3 ? 45 : d <= 6 ? 60 : 75, Math.max(3, Math.ceil(d)), 1, 3, 'halfround', false, SRC_WORLD));
}
// TSD-GD 건드릴 1날 — ⌀1.5–16.0(0.1mm) × 20·40·60·80D
for (const d of MM01(1.5, 16.0)) {
  for (const xd of [20, 40, 60, 80]) push(rec('D', 'TSD-GD', `${xd}DC`, d, Math.round(d * xd), Math.round(d * xd + 60), d <= 6 ? 10 : d <= 10 ? 16 : 20, 1, xd, 'gundrill', true, SRC_WORLD), '건드릴 머신·고압 급유(≥40bar)');
}
// TSD-BN 버니싱(다듬질 날) 드릴 — 알루미늄 하공 없이 정밀 구멍, 오일홀 3D, ⌀3.0–16.0(0.1mm)
for (const d of MM01(3.0, 16.0)) { const m = din6537(d, 3); push(rec('D', 'TSD-BN', '3DC', d, m.l1, m.l, m.sh, 2, 3, 'burnishing', true, SRC_WORLD), '드릴+버니싱 일체 · 알루미늄 IT7~8'); }

// ════════════════════════ 엔드밀 ════════════════════════
const EM_MM = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10, 10.5, 11, 11.5, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 24, 25, 32];
const EM_ALL = [...EM_MM.map(mm => ({ mm, label: '', inch: false })), ...EM_INCH.map(x => ({ ...x, inch: true }))];
const sfxI = (s: string, long: boolean, inch: boolean) => `${s}${long ? 'L' : ''}${inch ? 'I' : ''}`;

/** 스퀘어·볼·코너R 기본 라인 — 보통/롱 × 미터/인치 */
const emLine = (std: string, kinds: { s: string; fl: number; shape: 'square' | 'ball' | 'corner'; min?: number; max?: number; inch?: boolean }[]) => {
  for (const long of [false, true]) {
    for (const x of EM_ALL) {
      for (const k of kinds) {
        if (x.mm < (k.min ?? 1) - 1e-9 || x.mm > (k.max ?? 32) + 1e-9) continue;
        if (x.inch && k.inch === false) continue;
        const m = emDims(x.mm, long);
        const src = x.inch ? SRC_INCH : SRC_DIN6527;
        const note = x.label ? `${x.label}` : undefined;
        if (k.shape === 'corner') {
          for (const r of radiiFor(x.mm)) push(rec('E', std, sfxI(`${k.s}${rCode(r)}`, long, x.inch), x.mm, m.l1, m.l, m.sh, k.fl, 0, 'corner', false, src), `${note ? note + ' · ' : ''}R${fmtW(r)}`);
        } else if (k.shape === 'ball') {
          push(rec('E', std, sfxI(k.s, long, x.inch), x.mm, Math.max(2, Math.round(x.mm * (long ? 3 : 1.5))), m.l, m.sh, k.fl, 0, 'ball', false, src), `${note ? note + ' · ' : ''}R${fmtW(x.mm / 2)}`);
        } else {
          push(rec('E', std, sfxI(k.s, long, x.inch), x.mm, m.l1, m.l, m.sh, k.fl, 0, 'square', false, src), note);
        }
      }
    }
  }
};
emLine('TSE-G', [{ s: 'SQ4', fl: 4, shape: 'square' }, { s: 'SQ2', fl: 2, shape: 'square' }, { s: 'SQ3', fl: 3, shape: 'square' }, { s: 'B2', fl: 2, shape: 'ball' }, { s: 'CR4', fl: 4, shape: 'corner', min: 2 }]);
emLine('TSE-S', [{ s: 'SQ4', fl: 4, shape: 'square' }, { s: 'CR4', fl: 4, shape: 'corner', min: 2 }, { s: 'B2', fl: 2, shape: 'ball', inch: false }]);
emLine('TSE-H', [{ s: 'SQ4', fl: 4, shape: 'square' }, { s: 'B2', fl: 2, shape: 'ball' }, { s: 'CR4', fl: 4, shape: 'corner', min: 1 }, { s: 'SQ6', fl: 6, shape: 'square', min: 6, inch: false }]);
emLine('TSE-NT', [{ s: 'SQ4', fl: 4, shape: 'square', min: 3 }, { s: 'CR4', fl: 4, shape: 'corner', min: 3 }]);
emLine('TSE-AL', [{ s: 'SQ3', fl: 3, shape: 'square' }, { s: 'SQ2', fl: 2, shape: 'square' }, { s: 'B2', fl: 2, shape: 'ball' }, { s: 'CR3', fl: 3, shape: 'corner', min: 3 }]);

// TSE-HP 다이내믹(트로코이달) 가변리드 5·6·7날 — 스퀘어·코너R, ⌀3–32 보통/롱
for (const long of [false, true]) {
  for (const d of EM_MM.filter(x => x >= 3)) {
    const m = emDims(d, long);
    for (const fl of [5, 6, 7]) {
      if (fl === 7 && d < 8) continue;
      push(rec('E', 'TSE-HP', sfxI(`SQ${fl}`, long, false), d, Math.round(d * (long ? 4 : 3)), m.l + 8, m.sh, fl, 0, 'square', false, SRC_DIN6527));
      for (const r of radiiFor(d, 0.5)) push(rec('E', 'TSE-HP', sfxI(`CR${fl}${rCode(r)}`, long, false), d, Math.round(d * (long ? 4 : 3)), m.l + 8, m.sh, fl, 0, 'corner', false, SRC_DIN6527), `R${fmtW(r)}`);
    }
  }
}
// TSE-RF 황삭 칩 분할 3·4날 — ⌀3–32 보통/롱
for (const long of [false, true]) for (const d of EM_MM.filter(x => x >= 3)) {
  const m = emDims(d, long);
  for (const fl of [3, 4]) push(rec('E', 'TSE-RF', sfxI(`SQ${fl}`, long, false), d, m.l1, m.l, m.sh, fl, 0, 'rougher', false, SRC_DIN6527));
}
// TSE-HF 고이송 2·4날 — ⌀1–32
for (const d of EM_MM) {
  const m = emDims(d);
  for (const fl of d < 3 ? [2] : [2, 4]) push(rec('E', 'TSE-HF', `HF${fl}`, d, Math.max(0.5, Math.round(d * 0.8 * 10) / 10), m.l, m.sh, fl, 0, 'highfeed', false, SRC_WORLD), `등가 R${d <= 3 ? 0.3 : d <= 6 ? 0.75 : d <= 10 ? 1.0 : d <= 16 ? 1.5 : 2.5}`);
}
// TSE-LN 롱넥(금형) 2날 — 스퀘어·볼·코너R, ⌀0.1–6 × 넥 3·5·8·10·15·20×D
const LN_D = [0.1, 0.15, 0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6];
for (const d of LN_D) {
  for (const nx of [3, 5, 8, 10, 15, 20]) {
    const neck = r2(d * nx);
    if (neck > 60) continue;
    const n = `N${String(nx).padStart(2, '0')}`;
    const sh = d <= 3 ? 4 : 6;
    const l = Math.max(45, Math.round(neck + 40));
    const l1 = r2(Math.max(0.15, d * 1.2));
    push(rec('E', 'TSE-LN', `SQ2${n}`, d, l1, l, sh, 2, 0, 'square', false, SRC_WORLD), `넥 길이 ${fmtW(neck)}mm`);
    push(rec('E', 'TSE-LN', `B2${n}`, d, l1, l, sh, 2, 0, 'ball', false, SRC_WORLD), `R${fmtW(d / 2)} · 넥 길이 ${fmtW(neck)}mm`);
    for (const r of radiiFor(d, 0.02).filter(r => r < d / 2)) push(rec('E', 'TSE-LN', `CR2${rCode(r)}${n}`, d, l1, l, sh, 2, 0, 'corner', false, SRC_WORLD), `R${fmtW(r)} · 넥 길이 ${fmtW(neck)}mm`);
  }
}
// TSE-MC 마이크로 2날 스퀘어·볼 — ⌀0.03–0.09(0.01) · ⌀0.1–0.95(0.05)
for (const d of uniq([...range(0.03, 0.09, 0.01), ...range(0.1, 0.95, 0.05)])) {
  for (const [sfx, shp] of [['SQ2', 'square'], ['B2', 'ball']] as [string, string][]) {
    push(rec('E', 'TSE-MC', sfx, d, r2(Math.max(0.05, d * 1.5)), 45, 4, 2, 0, shp, false, SRC_WORLD));
  }
}
// TSE-BR 5축 — 코니컬 테이퍼볼(TB4)·배럴(BL4)·오벌(OV4), ⌀6–20
for (const d of [6, 8, 10, 12, 16, 20]) {
  const m = emDims(d);
  push(rec('E', 'TSE-BR', 'TB4', d, Math.round(d * 3), m.l + 15, m.sh, 4, 0, 'conical', false, SRC_IND), `팁 R${fmtW(Math.round(d * 0.2 * 2) / 2)} · 테이퍼`);
  push(rec('E', 'TSE-BR', 'BL4', d, Math.round(d * 2), m.l + 15, m.sh, 4, 0, 'barrel', false, SRC_IND), `배럴 R${d * 10} · 측벽 정삭`);
  push(rec('E', 'TSE-BR', 'OV4', d, Math.round(d * 1.5), m.l + 15, m.sh, 4, 0, 'oval', false, SRC_IND), '오벌(렌즈) · 바닥·벽 겸용');
}
// TSE-CH 면취 — 60°·90°·120° 4날 + 앞뒤 면취(X90), ⌀1–20
for (const d of [1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20]) {
  for (const a of [60, 90, 120]) push(rec('E', 'TSE-CH', `${a}`, d, Math.max(1, Math.round(d * 0.6)), d <= 6 ? 50 : 63, Math.max(3, d), d < 3 ? 2 : 4, 0, a === 90 ? 'chamfer90' : 'chamfer', false, SRC_WORLD), `${a}°`);
  if (d >= 3) push(rec('E', 'TSE-CH', 'X90', d, Math.round(d * 0.6), d <= 6 ? 50 : 63, d, 4, 0, 'chamfer', false, SRC_WORLD), '앞·뒤 면취 겸용(백 챔퍼)');
}
// TSE-TM 나사 밀 3날 — 미터 보통·가는나사, 유니파이 (key의 직경 = 커터 직경)
const TM_CD: Record<string, number> = { M3: 2.3, M4: 3.0, M5: 3.8, M6: 4.7, M8: 6.3, M10: 7.9, M12: 9.8, M16: 12.0 };
for (const t of ALL_THREADS) {
  if (t.major < 2) continue;
  const cd = TM_CD[t.code] ?? r2(Math.min(16, Math.round(t.major * 0.77 * 10) / 10));
  push(rec('E', 'TSE-TM', t.code, cd, Math.round(t.major * 2 + 4), cd <= 6 ? 57 : 72, Math.max(4, Math.ceil(cd)), 3, 0, 'thread', cd >= 6, SRC_IND), `${t.label}${t.pitch && !t.label.includes('×') ? t.pitch : ''} · 가공 깊이 2×D`);
}
// TSE-TD 드릴 나사 밀(하공+면취+나사 한 공구) — 미터 보통나사 M3–M16
for (const t of METRIC.filter(t => t.major >= 3 && t.major <= 16)) {
  push(rec('E', 'TSE-TD', t.code, t.tap, Math.round(t.major * 2 + 4), t.tap <= 6 ? 63 : 80, Math.max(6, Math.ceil(t.major)), 2, 0, 'drillthread', t.major >= 6, SRC_WORLD), `${t.label}${t.pitch} · 하공+나사 일체`);
}
// TSE-KW 키홈 2날 (폭 e8) — ⌀1–32 + 인치
for (const x of EM_ALL) { const m = emDims(x.mm); push(rec('E', 'TSE-KW', x.inch ? 'E8I' : 'E8', x.mm, Math.round(x.mm * 1.5), m.l, m.sh, 2, 0, 'keyway', false, x.inch ? SRC_INCH : SRC_WORLD), `${x.label ? x.label + ' · ' : ''}폭 공차 e8`); }
// TSE-TP 테이퍼(금형 구배) — 한쪽 0.5°·1°·1.5°·2°·3°·5° × 선단 ⌀0.5–10, 플랫(T)·볼(PB)
for (const d of [0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10]) {
  for (const a of [0.5, 1, 1.5, 2, 3, 5]) {
    const c = String(Math.round(a * 10)).padStart(2, '0');
    const sh = Math.max(4, Math.ceil(d + 3));
    push(rec('E', 'TSE-TP', `T${c}`, d, Math.round(10 + d * 3), d <= 3 ? 60 : 75, sh, d <= 2 ? 2 : 3, 0, 'taper', false, SRC_WORLD), `한쪽 구배 ${fmtW(a)}° · 선단 ⌀${fmtW(d)}`);
    push(rec('E', 'TSE-TP', `PB${c}`, d, Math.round(10 + d * 3), d <= 3 ? 60 : 75, sh, 2, 0, 'taperball', false, SRC_WORLD), `한쪽 구배 ${fmtW(a)}° · 선단 R${fmtW(d / 2)}`);
  }
}
// TSE-EG 각인 1날 — 날끝 10·15·20·30·45·60·90° × 선단 폭 0.05–0.5, key의 직경 = 생크
for (const sh of [3, 3.175, 4, 6]) for (const a of [10, 15, 20, 30, 45, 60, 90]) for (const w of [0.05, 0.1, 0.2, 0.3, 0.5]) {
  push(rec('E', 'TSE-EG', `${a}W${String(Math.round(w * 100)).padStart(2, '0')}`, sh, Math.round(sh * 1.2), sh <= 4 ? 40 : 50, sh, 1, 0, 'engraving', false, SRC_WORLD), `날끝 ${a}° · 선단 폭 ${w}`);
}
// TSE-TS T홈 커터 (DIN 851 계열 T홈 폭 5–28) — key의 직경 = 커터 외경
for (const [w, dd, mz] of [[5, 11, 4], [6, 12.5, 5], [8, 16, 6], [10, 18, 8], [12, 21, 10], [14, 25, 12], [18, 32, 16], [22, 40, 20], [28, 50, 24]] as [number, number, number][]) {
  push(rec('E', 'TSE-TS', 'TS', dd, w, dd <= 21 ? 70 : dd <= 32 ? 90 : 110, dd <= 16 ? 10 : dd <= 25 ? 16 : 25, dd < 20 ? 6 : 8, 0, 'tslot', false, SRC_WORLD), `T홈 폭 ${w} (M${mz}) · 날폭 ${w}`);
}
// TSE-KS 키시트·측면 홈 커터 — 외경 ⌀3–40 × 날폭 0.5–8 (KSxx = 날폭×10)
for (const dd of [3, 4, 5, 6, 8, 10, 12, 16, 20, 25, 32, 40]) for (const w of [0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8]) {
  if (w > dd / 3 + 1e-9 || w < dd / 25) continue;
  push(rec('E', 'TSE-KS', `KS${String(Math.round(w * 10)).padStart(2, '0')}`, dd, w, dd <= 12 ? 57 : 75, dd <= 6 ? 4 : dd <= 12 ? 6 : dd <= 20 ? 10 : 16, dd <= 8 ? 4 : dd <= 16 ? 6 : 8, 0, 'keyseat', false, SRC_WORLD), `날폭 ${w}`);
}
// TSE-DV 도브테일 30°·45°·60° — ⌀3–40
for (const dd of [3, 4, 6, 8, 10, 12, 16, 20, 25, 32, 40]) for (const a of [30, 45, 60]) {
  push(rec('E', 'TSE-DV', `${a}`, dd, r2(dd * 0.35), dd <= 12 ? 57 : 75, dd <= 6 ? 4 : dd <= 12 ? 6 : dd <= 20 ? 12 : 16, dd <= 8 ? 4 : dd <= 16 ? 6 : 8, 0, 'dovetail', false, SRC_WORLD), `${a}° 더브테일 홈`);
}
// TSE-UC 언더컷(롤리팝) 270° 볼 4날 — ⌀1–20
for (const d of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 16, 20]) push(rec('E', 'TSE-UC', 'UC', d, d, d <= 6 ? 60 : 75, Math.max(3, Math.ceil(d * 0.8)), d < 3 ? 2 : 4, 0, 'lollipop', false, SRC_WORLD), '270° 구형 날 · 뒷면·언더컷');
// TSE-RD 코너 라운딩(볼록 R) — R0.1–10, key의 직경 = R
for (const r of [0.1, 0.2, 0.25, 0.3, 0.4, 0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) push(rec('E', 'TSE-RD', 'RD', r, r2(r * 2), r <= 2 ? 57 : 75, r <= 1 ? 6 : r <= 3 ? 8 : r <= 5 ? 12 : 16, 4, 0, 'cornerround', false, SRC_WORLD), `모서리 R${fmtW(r)}`);
// TSE-CV 오목 R(컨케이브) — 볼록 반원 형상 가공, R0.5–10, key의 직경 = R
for (const r of [0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) push(rec('E', 'TSE-CV', 'CV', r, r2(r * 2), r <= 2 ? 57 : 75, r <= 2 ? 8 : r <= 5 ? 12 : 20, 4, 0, 'concave', false, SRC_WORLD), `오목 R${fmtW(r)} · 볼록 반원 성형`);
// TSE-DM 드릴밀 — 선단 60°·90°·120°, ⌀1–20
for (const d of [1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20]) for (const a of [60, 90, 120]) {
  const m = emDims(d);
  push(rec('E', 'TSE-DM', `DM${a}`, d, Math.round(d * 2), m.l, m.sh, d < 3 ? 2 : 4, 0, 'drillmill', false, SRC_WORLD), `선단 ${a}° · 진입·면취·측면`);
}
// TSE-SF 수지·비철 1날(O-flute) — ⌀1–12 + 인치
for (const x of EM_ALL.filter(x => x.mm <= 12.7)) { const m = emDims(x.mm); push(rec('E', 'TSE-SF', x.inch ? 'F1I' : 'F1', x.mm, Math.round(x.mm * 2.5), m.l, m.sh, 1, 0, 'singleflute', false, x.inch ? SRC_INCH : SRC_WORLD), x.label || undefined); }
// TSE-CP 라우터 — 업컷(UP2)·다운컷(DN2)·압축(CP2) 2날, 목재·복합재·수지 ⌀3–12 + 인치 1/8–1/2
for (const x of [...[3, 4, 5, 6, 8, 10, 12].map(mm => ({ mm, label: '', inch: false })), ...[8, 12, 16, 24, 32].map(n => ({ mm: r2(n / 64 * IN), label: frac(n, 64), inch: true }))]) {
  for (const s of ['UP2', 'DN2', 'CP2']) push(rec('E', 'TSE-CP', `${s}${x.inch ? 'I' : ''}`, x.mm, Math.round(x.mm * 3.5), x.mm <= 6.35 ? 60 : 80, Math.ceil(x.mm), 2, 0, s === 'CP2' ? 'compression' : 'router', false, x.inch ? SRC_INCH : SRC_WORLD), `${x.label ? x.label + ' · ' : ''}${s === 'UP2' ? '업컷' : s === 'DN2' ? '다운컷' : '압축(상하면 버 없음)'}`);
}
// TSE-PC PCB 라우터(콘컷) — ⌀0.3–3.175, 0.05mm, 생크 3.175
for (const d of uniq([...range(0.3, 3.15, 0.05), 3.175])) push(rec('E', 'TSE-PC', 'PC', d, r2(Math.max(1, d * 3)), 38.1, 3.175, d < 0.8 ? 2 : 8, 0, 'pcbrouter', false, SRC_WORLD), '생크 3.175 · PCB 외형 가공');

// ════════════════════════ 리머·보링 ════════════════════════
// TSR-ST 스트레이트 · TSR-HX 헬리컬 — H7 ⌀1.0–25.0(0.1mm) + 1/100mm 정밀 사이즈(P) ⌀0.30–20.05 + 인치(IN)
const reamDims = (d: number) => ({ l1: Math.round(Math.max(6, d * 2)), l: d <= 3 ? 50 : d <= 6 ? 60 : d <= 10 ? 75 : d <= 14 ? 90 : d <= 20 ? 100 : 125, sh: d <= 3 ? 3 : d <= 6 ? 6 : Math.ceil(d) });
for (const std of ['TSR-ST', 'TSR-HX']) {
  const shape = std === 'TSR-ST' ? 'straight' : 'helical';
  for (const d of MM01(1.0, 25.0)) { const m = reamDims(d); push(rec('R', std, 'H7', d, m.l1, m.l, m.sh, d < 6 ? 4 : 6, 0, shape, d >= 6, SRC_WORLD), 'H7'); }
  for (const d of range(0.30, 20.05, 0.01)) { const m = reamDims(d); push(rec('R', std, 'P', d, m.l1, m.l, m.sh, d < 6 ? 4 : 6, 0, shape, d >= 6, SRC_WORLD), '1/100mm 정밀 사이즈 · 공차 0~+0.005'); }
  for (const x of FRAC64(4, 64)) { const m = reamDims(x.mm); push(rec('R', std, 'IN', x.mm, m.l1, m.l, m.sh, x.mm < 6 ? 4 : 6, 0, shape, x.mm >= 6, SRC_INCH), x.label); }
}
// TSR-DR 드릴 리머 H7 (하공 없이) — ⌀3.0–16.0, 0.1mm
for (const d of MM01(3.0, 16.0)) { const m = din6537(d, 3); push(rec('R', 'TSR-DR', 'H7', d, m.l1, m.l, m.sh, 4, 3, 'drillreamer', true, SRC_WORLD), 'H7 · 3D'); }
// TSR-BB 소경 보링바 — 최소 가공경 ⌀0.3–8 × 돌출 2·4·6×D
for (const d of [0.3, 0.4, 0.5, 0.6, 0.8, 1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8]) for (const px of [2, 4, 6]) {
  push(rec('R', 'TSR-BB', `BB${px}`, d, r2(d * px), d <= 2 ? 40 : 50, d <= 3 ? 4 : 6, 1, px, 'borer', d >= 3, SRC_WORLD), `최소 가공경 ⌀${fmtW(d)} · 돌출 ${px}×D`);
}

// ════════════════════════ 탭 ════════════════════════
// TST-SP 포인트(관통) · TST-CU 스파이럴(막힘) · TST-ST 직선홈(주철·고경도) · TST-FM 전조(칩 없음) — 미터 보통·가는나사, 유니파이 (key의 직경 = 호칭경)
const TAPS: [string, string, string][] = [['TST-SP', 'tap-point', '관통 구멍'], ['TST-CU', 'tap-spiral', '막힌 구멍'], ['TST-ST', 'tap-straight', '주철·고경도·단칩'], ['TST-FM', 'tap-form', '전조(칩 없음)·연성재']];
for (const t of ALL_THREADS) for (const [std, shape, use] of TAPS) {
  const fl = std === 'TST-FM' ? 0 : t.major <= 6 ? 3 : 4;
  push(rec('T', std, t.code, t.major, Math.round(t.major * 2 + 4), t.major <= 3 ? 46 : t.major <= 6 ? 63 : t.major <= 12 ? 89 : 110, Math.max(3, Math.ceil(t.major * 0.8)), fl, 0, shape, t.major >= 6 && std !== 'TST-ST', SRC_IND),
    `${t.label}${t.pitch && !t.label.includes('×') ? t.pitch : ''} · ${use}${std === 'TST-FM' ? ` · 하공 ⌀${r2(t.major - (parseFloat(t.pitch.replace('×', '')) || 0) * 0.45)}` : ` · 하공 ⌀${t.tap}`}`);
}

// ════════════════════════ 5차 보강 (2026-12-06) — 대구텍·YG-1·Kyocera SGS·Kennametal·Horn·Micro 100·OSG·McMaster 대조 ════════════════════════
// TSD-CF CFRP·복합재 드릴 — 8면(이중각 145°/90°) 2날 3D · 단검형(Dagger) · W포인트(브래드) — 박리·버 억제
for (const d of MM01(2.5, 12.7)) { const m = din6537(d, 3); push(rec('D', 'TSD-CF', '8F', d, m.l1, m.l, m.sh, 2, 3, 'point', false, SRC_WORLD), '8면 이중각 145°/90° · CFRP·GFRP'); }
for (const x of inchDrills(2.48, 12.7)) { const m = din6537(x.mm, 3); push(rec('D', 'TSD-CF', '8FI', x.mm, m.l1, m.l, m.sh, 2, 3, 'point', false, SRC_INCH), `${x.label} · 8면 이중각`); }
for (const d of range(3, 12, 0.5)) { const m = din6537(d, 5); push(rec('D', 'TSD-CF', 'DG', d, m.l1, m.l, m.sh, 2, 5, 'point', false, SRC_WORLD), '단검형(Dagger) · 적층판 관통'); }
for (const d of range(3, 12, 0.5)) { const m = din6537(d, 3); push(rec('D', 'TSD-CF', 'BP', d, m.l1, m.l, m.sh, 2, 3, 'point', false, SRC_WORLD), 'W포인트(브래드) · 입구 섬유 절단'); }
// TSE-DC 다이아몬드 코팅 엔드밀 — 흑연(그래파이트)·CFRP·세라믹 그린바디 — 스퀘어 2·4날 · 볼 · 코너R
emLine('TSE-DC', [{ s: 'SQ2', fl: 2, shape: 'square', max: 12, inch: false }, { s: 'SQ4', fl: 4, shape: 'square', min: 3, max: 12, inch: false }, { s: 'B2', fl: 2, shape: 'ball', max: 12, inch: false }, { s: 'CR2', fl: 2, shape: 'corner', min: 2, max: 12, inch: false }]);
// TSR-TP 테이퍼 핀 리머 1:50 (DIN 9·DIN 1898 계열) — 소단경 ⌀1–12, 직선홈·나선홈
for (const d of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12]) for (const v of ['TP50', 'TP50S']) {
  const l1 = Math.round(20 + d * 6);
  push(rec('R', 'TSR-TP', v, d, l1, l1 + (d <= 3 ? 30 : 45), Math.ceil(d + l1 / 50), d <= 3 ? 3 : 4, 0, v === 'TP50' ? 'straight' : 'helical', false, SRC_IND), `1:50 테이퍼 · 소단경 ⌀${fmtW(d)} · 대단경 ⌀${r2(d + l1 / 50)}${v === 'TP50S' ? ' · 나선홈(관통)' : ''}`);
}
// TSR-GV 소경 내경 홈 바 — 최소 내경 ⌀3–12 × 홈 폭 0.5–2.0 (스냅링·O링 홈)
for (const b of [3, 4, 5, 6, 8, 10, 12]) for (const w of [0.5, 0.8, 1, 1.5, 2].filter(w => w <= b / 3 + 1e-9)) {
  push(rec('R', 'TSR-GV', `W${String(Math.round(w * 10)).padStart(2, '0')}`, b, r2(b * 2.5), b <= 5 ? 40 : 50, b <= 5 ? 4 : b <= 8 ? 6 : 8, 1, 0, 'borer', b >= 6, SRC_WORLD), `최소 내경 ⌀${b} · 홈 폭 ${fmtW(w)} · 홈 깊이 ~${r2(Math.min(1.5, b * 0.15))}`);
}
// TSR-TH 소경 내경 나사 바 — 미터 보통·가는나사 (최소 내경 = 나사 하공)
for (const t of [...METRIC, ...METRIC_FINE].filter(t => t.major >= 3 && t.major <= 20)) {
  push(rec('R', 'TSR-TH', t.code, t.tap, r2(t.major * 2.5), t.major <= 6 ? 40 : 50, t.major <= 5 ? 4 : t.major <= 10 ? 6 : 8, 1, 0, 'borer', t.major >= 6, SRC_WORLD), `${t.label}${t.label.includes('×') ? '' : t.pitch} 내경 나사 · 최소 내경 ⌀${t.tap}`);
}
// TSR-BK 백챔퍼·역면취 미니 바 — 최소 구멍 ⌀2–12, 45°·30°
for (const b of [2, 2.5, 3, 4, 5, 6, 8, 10, 12]) for (const a of [45, 30]) {
  push(rec('R', 'TSR-BK', `BC${a}`, b, r2(b * 3), b <= 4 ? 40 : 50, b <= 4 ? 4 : b <= 8 ? 6 : 8, 1, 0, 'borer', b >= 6, SRC_WORLD), `최소 구멍 ⌀${fmtW(b)} · 뒷면 ${a}° 면취·버 제거`);
}
// TST-PT 관용 나사 탭 — Rc(PT 테이퍼)·G(PF 평행)·NPT — 1/16–1
const PIPE: [string, string, number, number, number, number, number, number][] = [ // 코드, 호칭, Rc/G 외경, NPT 외경, Rc 하공, G 하공, NPT 하공, 산수
  ['116', '1/16', 7.723, 7.895, 6.6, 6.8, 6.3, 28], ['18', '1/8', 9.728, 10.287, 8.4, 8.8, 8.7, 28], ['14', '1/4', 13.157, 13.716, 11.2, 11.8, 11.1, 19],
  ['38', '3/8', 16.662, 17.145, 14.75, 15.25, 14.3, 19], ['12', '1/2', 20.955, 21.336, 18.25, 19.0, 17.9, 14], ['34', '3/4', 26.441, 26.67, 23.75, 24.5, 23.0, 14], ['1', '1', 33.249, 33.401, 30.0, 30.75, 29.0, 11],
];
for (const [c, n, dg, dn, hr, hg, hn, tpi] of PIPE) {
  const l1 = dg < 10 ? 11 : dg < 17 ? 16 : dg < 27 ? 21 : 26, l = dg < 10 ? 56 : dg < 17 ? 64 : dg < 27 ? 82 : 95, sh = dg < 10 ? 8 : dg < 17 ? 12 : dg < 27 ? 16 : 20;
  push(rec('T', 'TST-PT', `RC${c}`, dg, l1, l, sh, dg < 10 ? 4 : 5, 0, 'tap-pipe', true, SRC_IND), `Rc${n} (PT · 테이퍼 1:16) · ${tpi}산 · 하공 ⌀${hr}`);
  push(rec('T', 'TST-PT', `G${c}`, dg, l1, l, sh, dg < 10 ? 4 : 5, 0, 'tap-pipe', true, SRC_IND), `G${n} (PF · 평행) · ${tpi}산 · 하공 ⌀${hg}`);
  push(rec('T', 'TST-PT', `NPT${c}`, dn, l1, l, sh, dn < 10 ? 4 : 5, 0, 'tap-pipe', true, SRC_INCH), `NPT ${n}-${c === '1' ? '11.5' : tpi === 28 ? 27 : tpi === 19 ? 18 : 14} · 테이퍼 1:16 · 하공 ⌀${hn}`);
}
// TST-EG STI(헬리코일 삽입) 탭 — EG M3–M20
for (const [m, p, maj, hole] of [[3, 0.5, 3.65, 3.2], [4, 0.7, 4.91, 4.2], [5, 0.8, 6.04, 5.2], [6, 1.0, 7.3, 6.3], [8, 1.25, 9.62, 8.4], [10, 1.5, 11.95, 10.5], [12, 1.75, 14.27, 12.5], [14, 2.0, 16.6, 14.5], [16, 2.0, 18.6, 16.5], [18, 2.5, 21.25, 18.75], [20, 2.5, 23.25, 20.75]]) {
  for (const [v, sh2, use] of [['SP', 'tap-point', '관통'], ['CU', 'tap-spiral', '막힘']] as const) {
    push(rec('T', 'TST-EG', `EGM${m}${v}`, maj, Math.round(maj * 2 + 4), maj <= 7 ? 63 : maj <= 14 ? 89 : 110, Math.max(4, Math.ceil(maj * 0.8)), maj <= 7 ? 3 : 4, 0, sh2, maj >= 7, SRC_IND), `EG M${m}×${p} (헬리코일 M${m}용) · ${use} · 하공 ⌀${hole}`);
  }
}
// TST-LS 롱섕크 탭 — 깊은 자리·간섭 회피, 미터 M3–M20 · 포인트/스파이럴
for (const t of METRIC.filter(t => t.major >= 3 && t.major <= 20)) for (const [v, sh2, use] of [['SP', 'tap-point', '관통'], ['CU', 'tap-spiral', '막힘']] as const) {
  push(rec('T', 'TST-LS', `${t.code}${v}`, t.major, Math.round(t.major * 2 + 4), t.major <= 6 ? 100 : t.major <= 12 ? 150 : 200, Math.max(3, Math.ceil(t.major * 0.8)), t.major <= 6 ? 3 : 4, 0, sh2, t.major >= 6, SRC_IND), `${t.label}${t.pitch} · 롱섕크 · ${use} · 하공 ⌀${t.tap}`);
}
// 왼나사 탭 — TST-SP·TST-CU 미터 M3–M20 LH
for (const t of METRIC.filter(t => t.major >= 3 && t.major <= 20)) for (const [std, shape, use] of [['TST-SP', 'tap-point', '관통'], ['TST-CU', 'tap-spiral', '막힘']] as const) {
  push(rec('T', std, `${t.code}LH`, t.major, Math.round(t.major * 2 + 4), t.major <= 3 ? 46 : t.major <= 6 ? 63 : t.major <= 12 ? 89 : 110, Math.max(3, Math.ceil(t.major * 0.8)), t.major <= 6 ? 3 : 4, 0, shape, t.major >= 6, SRC_IND), `${t.label}${t.pitch} 왼나사(LH) · ${use} · 하공 ⌀${t.tap}`);
}

// ════════════════════════════════════════════════════
const byKeyMap = new Map<string, SpecRecord>();
for (const r of list) if (!byKeyMap.has(r.key)) byKeyMap.set(r.key, r);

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
export { SERIES } from './series';
