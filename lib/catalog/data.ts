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
    push(rec('D', 'TSD-MC', `${xd}D${c ? 'C' : ''}`, d, l1, Math.max(xd <= 8 ? 38 : xd <= 15 ? 50 : 70, Math.ceil((l1 + 25) / 5) * 5), 3, 2, xd, 'point', c, SRC_WORLD)); // 전장은 날 길이 + 자루 물림 25mm 이상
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
  push(rec('R', 'TSR-TH', t.code, t.tap, r2(t.major * 2.5), Math.max(t.major <= 6 ? 40 : 50, Math.ceil((t.major * 2.5 + 25) / 5) * 5), t.major <= 5 ? 4 : t.major <= 10 ? 6 : 8, 1, 0, 'borer', t.major >= 6, SRC_WORLD), `${t.label}${t.label.includes('×') ? '' : t.pitch} 내경 나사 · 최소 내경 ⌀${t.tap}`);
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

// ════════════════════════ 6차 보강 (2026-12-06) — Grainger·Zoro·Fastenal·Travers·MISUMI·Monotaro·1688·아이마켓·Harvey·YAMAWA·Vargus·Emuge·Sowa·M.A. Ford·Hoffmann 대조 ════════════════════════
// TSE-RB 초경 로터리 버 — 형상 SA~SN(ISO 7755 계열 · 미국 트레이드 코드), 헤드 ⌀3–16 + 인치, 더블컷(D)·싱글컷(S)·알루미늄컷(A). key의 직경 = 헤드 지름
const BUR: [string, string, number][] = [ // 코드, 형상, 헤드 길이 배수
  ['SA', '원통', 2.0], ['SB', '원통 · 끝날 있음', 2.0], ['SC', '원통 볼노즈', 2.0], ['SD', '구(볼)', 0.9], ['SE', '타원(오벌)', 1.6], ['SF', '트리 · 끝 둥금', 2.0], ['SG', '트리 · 끝 뾰족', 2.0],
  ['SH', '불꽃(플레임)', 2.4], ['SJ', '60° 원뿔', 0.9], ['SK', '90° 원뿔', 0.5], ['SL', '테이퍼 · 끝 둥금', 2.4], ['SM', '뾰족 원뿔', 2.0], ['SN', '역테이퍼', 1.0],
];
const BUR_CUT: [string, string][] = [['D', '더블컷(범용·강)'], ['S', '싱글컷(주철·경질)'], ['A', '알루미늄컷(비철·수지)']];
for (const [code, shapeName, k] of BUR) for (const [c, cutName] of BUR_CUT) {
  for (const d of [3, 4, 5, 6, 8, 10, 12, 16]) { const sh = d <= 5 ? 3 : 6; push(rec('E', 'TSE-RB', `${code}${c}`, d, r2(d * k), Math.round(d * k + (sh === 3 ? 38 : 45)), sh, 0, 0, 'burr', false, SRC_WORLD), `${shapeName} · ${cutName} · 생크 ${sh}`); }
  for (const n of [8, 12, 16, 24, 32, 40]) { const mm = r2(n / 64 * IN), sh = n <= 8 ? 3.175 : 6.35; push(rec('E', 'TSE-RB', `${code}${c}I`, mm, r2(mm * k), Math.round(mm * k + (n <= 8 ? 38 : 45)), sh, 0, 0, 'burr', false, SRC_INCH), `${frac(n, 64)} · ${shapeName} · ${cutName} · 생크 ${n <= 8 ? '1/8"' : '1/4"'}`); }
}
// TSE-SS 초경 메탈 슬리팅쏘 — DIN 1837 A(가는 날)·DIN 1838 B(굵은 날), 외경 ⌀20–80 × 두께 0.2–6. 코드 A020 = 가는 날 두께 0.20. L1 = 두께, 생크 칸 = 구멍(보어) 지름
for (const [dd, bore] of [[20, 5], [25, 8], [32, 8], [40, 10], [50, 13], [63, 16], [80, 22]]) for (const t of [0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6]) {
  if (t < dd / 160 || t > dd / 10 + 1e-9) continue;
  for (const [ty, nm, z] of [['A', 'DIN 1837 A · 가는 날', Math.round(dd * 1.6 / 8) * 8], ['B', 'DIN 1838 B · 굵은 날', Math.round(dd * 0.8 / 8) * 8]] as [string, string, number][]) {
    push(rec('E', 'TSE-SS', `${ty}${String(Math.round(t * 100)).padStart(3, '0')}`, dd, t, t, bore, Math.max(16, z), 0, 'saw', false, SRC_IND), `${nm} · 두께 ${fmtW(t)} · 구멍 ⌀${bore} · 날수 ${Math.max(16, z)}`);
  }
}
// TSE-DE 더블엔드(양끝 날) 엔드밀 — 스퀘어 2·4날 · 볼 2날, ⌀1–12 + 인치 1/32–1/2
for (const x of EM_ALL.filter(x => x.mm <= 12.7)) for (const [sfx, fl, shp] of [['DSQ2', 2, 'square'], ['DSQ4', 4, 'square'], ['DB2', 2, 'ball']] as [string, number, string][]) {
  if (fl === 4 && x.mm < 2) continue;
  const sh = emDims(x.mm).sh, l1 = Math.max(2, Math.round(x.mm * 2));
  push(rec('E', 'TSE-DE', `${sfx}${x.inch ? 'I' : ''}`, x.mm, l1, Math.round(l1 * 2 + Math.max(30, sh * 4)), sh, fl, 0, shp, false, x.inch ? SRC_INCH : SRC_WORLD), `${x.label ? x.label + ' · ' : ''}양끝 날 · 한쪽 날 길이 ${l1}`);
}
// TSE-WD 우드러프 키시트 커터 — ANSI 번호(#204~#1212: 뒤 두 자리 = 지름 1/8", 앞자리 = 폭 1/32") · DIN 850(폭×지름 mm). key의 직경 = 커터 외경
for (const no of [202, 203, 204, 304, 305, 404, 405, 406, 505, 506, 507, 606, 607, 608, 609, 807, 808, 809, 810, 811, 812, 1008, 1009, 1010, 1011, 1012, 1210, 1211, 1212]) {
  const w = Math.floor(no / 100) / 32 * IN, dd = (no % 100) / 8 * IN;
  push(rec('E', 'TSE-WD', `WD${no}`, r2(dd), r2(w), 57, dd <= 13 ? 10 : 12.7, dd <= 13 ? 6 : dd <= 26 ? 8 : 10, 0, 'keyseat', false, SRC_INCH), `ANSI #${no} · 폭 ${frac(Math.floor(no / 100), 32)} × 지름 ${frac(no % 100, 8)}`);
}
for (const [b, dd] of [[1, 4], [1.5, 7], [2, 7], [2, 10], [2.5, 10], [3, 10], [3, 13], [3, 16], [4, 13], [4, 16], [4, 19], [5, 16], [5, 19], [5, 22], [6, 22], [6, 25], [6, 28], [8, 28], [8, 32], [10, 32]]) {
  push(rec('E', 'TSE-WD', `WM${String(Math.round(b * 10)).padStart(3, '0')}`, dd + 0.5, b, 57, dd <= 13 ? 6 : dd <= 22 ? 10 : 12, dd <= 13 ? 6 : dd <= 22 ? 8 : 10, 0, 'keyseat', false, SRC_IND), `DIN 850 · 키 ${fmtW(b)}×${dd} (폭×지름) · 커터 외경 ⌀${dd + 0.5}`);
}
// TSE-DA 더블앵글 커터(V홈·앞뒤 면취·나사 릴리프) — 사잇각 60°·90°, 외경 ⌀3–20
for (const dd of [3, 4, 6, 8, 10, 12, 16, 20]) for (const a of [60, 90]) {
  push(rec('E', 'TSE-DA', `DA${a}`, dd, r2(dd * (a === 60 ? 0.45 : 0.3)), dd <= 12 ? 57 : 75, dd <= 6 ? 4 : dd <= 12 ? 6 : 10, dd <= 8 ? 4 : 6, 0, 'doubleangle', false, SRC_WORLD), `사잇각 ${a}° · V홈·앞뒤 면취`);
}
// TSE-DV O링 더브테일 홈 커터(홈 벽 66° · 목 R) — 외경 ⌀2–12
for (const dd of [2, 3, 4, 5, 6, 8, 10, 12]) push(rec('E', 'TSE-DV', 'OR66', dd, r2(dd * 0.3), dd <= 6 ? 50 : 63, dd <= 4 ? 4 : dd <= 8 ? 6 : 8, dd <= 6 ? 4 : 6, 0, 'dovetail', false, SRC_WORLD), 'O링 더브테일 홈 · 벽 66° · 모서리 R');
// TSE-UC 롤리팝 감싸는 각 220°·300° 추가 (기본 UC = 270°)
for (const d of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 16, 20]) for (const w of [220, 300]) {
  push(rec('E', 'TSE-UC', `LP${w}`, d, r2(d * (w === 220 ? 0.75 : 0.95)), d <= 6 ? 60 : 75, Math.max(3, Math.ceil(d * 0.8)), d < 3 ? 2 : 4, 0, 'lollipop', false, SRC_WORLD), `${w}° 구형 날 · ${w === 220 ? '목이 굵어 강성 우선' : '깊은 언더컷'}`);
}
// TSE-CP 복합재 다이아몬드컷(버 타입) 라우터 — 끝 형상: 버 엔드(DCB)·드릴 포인트(DCD)·피시테일(DCF), ⌀3–12 + 인치
for (const x of [...[3, 4, 5, 6, 8, 10, 12].map(mm => ({ mm, label: '', inch: false })), ...[8, 12, 16, 24, 32].map(n => ({ mm: r2(n / 64 * IN), label: frac(n, 64), inch: true }))]) {
  for (const [s2, nm] of [['DCB', '버 엔드(측면 가공)'], ['DCD', '드릴 포인트(진입 가능)'], ['DCF', '피시테일(박판 진입)']]) push(rec('E', 'TSE-CP', `${s2}${x.inch ? 'I' : ''}`, x.mm, Math.round(x.mm * 3), x.mm <= 6.35 ? 60 : 80, Math.ceil(x.mm), 0, 0, 'router', false, x.inch ? SRC_INCH : SRC_WORLD), `${x.label ? x.label + ' · ' : ''}다이아몬드컷 · ${nm} · CFRP·GFRP`);
}
// TSD-C NC 스팟 각도 추가 — 60°·82°(인치 접시)·142°(초경 드릴 선단각 맞춤)
for (const d of [1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20]) for (const a of [60, 82, 142]) {
  push(rec('D', 'TSD-C', `${a}`, d, Math.round(d * 1.5), d <= 3 ? 38 : d <= 6 ? 50 : d <= 10 ? 63 : 75, Math.max(3, d), 2, 0, 'spot120', false, SRC_IND), `${a}°${a === 142 ? ' · 140° 초경 드릴 앞가공' : a === 82 ? ' · 인치 접시머리 면취' : ''}`);
}
// TSD-CS 카운터싱크 100°(항공 리벳·접시) 3날 + 1날(떨림 억제) 60·82·90·100°
for (const d of [3, 4, 5, 6, 6.3, 8, 10, 10.4, 12.4, 12.5, 16, 16.5, 20, 20.5, 25]) {
  const base = [Math.round(d * 0.5), d <= 10.4 ? 50 : d <= 16.5 ? 60 : 70, d <= 10.4 ? 6 : d <= 16.5 ? 10 : 12] as const;
  push(rec('D', 'TSD-CS', '100', d, base[0], base[1], base[2], 3, 0, 'countersink', false, SRC_WORLD), '100° 접시자리 (항공 규격)');
  for (const a of [60, 82, 90, 100]) push(rec('D', 'TSD-CS', `1F${a}`, d, base[0], base[1], base[2], 1, 0, 'countersink', false, SRC_WORLD), `${a}° · 1날(떨림 억제)`);
}
// 리머 인치 번호(#)·문자(A–Z) 사이즈 — TSR-ST·TSR-HX
for (const std of ['TSR-ST', 'TSR-HX']) for (const x of inchDrills(1.0, 10.5)) {
  const m = reamDims(x.mm); push(rec('R', std, 'IN', x.mm, m.l1, m.l, m.sh, x.mm < 6 ? 4 : 6, 0, std === 'TSR-ST' ? 'straight' : 'helical', x.mm >= 6, SRC_INCH), x.label);
}
// TSR-RB 초경 로터리 브로치 — 육각(HX, 맞변 1.3–8) · 헥사로브/별(TX, T5–T50). 생크 8 × 전장 28 (브로치 홀더 별도). key의 직경 = 육각 맞변 / 별 외접 지름
for (const af of [1.3, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8]) push(rec('R', 'TSR-RB', 'HX', af, r2(af * 1.5), 28, 8, 6, 0, 'broach', false, SRC_IND), `육각 맞변 ${fmtW(af)} · 가공 깊이 ~${fmtW(r2(af * 1.5))}`);
for (const [t, a] of [[5, 1.42], [6, 1.7], [7, 1.99], [8, 2.31], [9, 2.5], [10, 2.74], [15, 3.27], [20, 3.86], [25, 4.43], [27, 4.99], [30, 5.52], [40, 6.65], [45, 7.82], [50, 8.83]]) push(rec('R', 'TSR-RB', 'TX', a, r2(a * 1.3), 28, 8, 6, 0, 'broach', false, SRC_IND), `T${t} 헥사로브(별) · 외접 ⌀${a}`);

// ── 나사 규격 확장: 미터 미니어처 M1–M1.4 · 유니파이 번호 #0–#3·#5·#12 · MJ(항공) ──
const METRIC_MINI: Th[] = ([['M1', 'M1', 1, 0.25, 0.75], ['M1P2', 'M1.2', 1.2, 0.25, 0.95], ['M1P4', 'M1.4', 1.4, 0.3, 1.1]] as [string, string, number, number, number][]).map(([code, label, major, p, tap]) => ({ code, label, major, pitch: `×${p}`, tap }));
const UNIFIED_MINI: Th[] = ([
  ['UF06', '#0-80 UNF', 1.52, 1.2], ['UC07', '#1-64 UNC', 1.85, 1.5], ['UF07', '#1-72 UNF', 1.85, 1.55], ['UC09', '#2-56 UNC', 2.18, 1.8], ['UF09', '#2-64 UNF', 2.18, 1.85],
  ['UC10', '#3-48 UNC', 2.52, 2.1], ['UF10', '#3-56 UNF', 2.52, 2.15], ['UC12', '#5-40 UNC', 3.18, 2.6], ['UF12', '#5-44 UNF', 3.18, 2.7], ['UC22', '#12-24 UNC', 5.49, 4.5], ['UF22', '#12-28 UNF', 5.49, 4.6],
] as [string, string, number, number][]).map(([code, label, major, tap]) => ({ code, label, major, pitch: '', tap }));
for (const t of [...METRIC_MINI, ...UNIFIED_MINI]) {
  for (const [std, shape, use] of TAPS) {
    if (t.major < 1.5 && std === 'TST-CU') continue; // M1.4 이하 스파이럴은 제외(강도) — 포인트·직선홈·전조로 대응
    push(rec('T', std, t.code, t.major, Math.max(4, Math.round(t.major * 2 + 4)), t.major <= 3 ? 46 : 63, 3, std === 'TST-FM' ? 0 : 3, 0, shape, false, SRC_IND),
      `${t.label}${t.pitch} · ${use}${std === 'TST-FM' ? ` · 하공 ⌀${r2(t.major - (parseFloat(t.pitch.replace('×', '')) || (t.major - t.tap)) * 0.45)}` : ` · 하공 ⌀${t.tap}`}`);
  }
  const cd = r2(Math.round(t.major * 0.72 * 100) / 100);
  push(rec('E', 'TSE-TM', t.code, cd, r2(t.major * 2), 40, 3, 3, 0, 'thread', false, SRC_IND), `${t.label}${t.pitch} · 미니어처 · 가공 깊이 2×D`);
  if (t.major >= 1.5) push(rec('D', 'TSD-ST', t.code, t.tap, Math.round(t.tap * 3 + 4), 45, 3, 2, 3, 'step', false, SRC_IND), `${t.label} 탭 하공 ⌀${t.tap} + 90° 면취`);
}
// MJ 나사(항공 · 골 바닥 R, ISO 5855) 탭 — M3–M12, 포인트·스파이럴. 하공은 일반 미터보다 큼(≈ 호칭 − 0.95×피치)
for (const t of METRIC.filter(t => t.major >= 3 && t.major <= 12 && Number.isInteger(t.major))) for (const [std, shape, use] of [['TST-SP', 'tap-point', '관통'], ['TST-CU', 'tap-spiral', '막힘']] as const) {
  const p = parseFloat(t.pitch.replace('×', ''));
  push(rec('T', std, `MJ${t.major}`, t.major, Math.round(t.major * 2 + 4), t.major <= 3 ? 46 : t.major <= 6 ? 63 : 89, Math.max(3, Math.ceil(t.major * 0.8)), t.major <= 6 ? 3 : 4, 0, shape, t.major >= 6, SRC_IND), `MJ${t.major}${t.pitch} (항공 · 골 R) · ${use} · 하공 ⌀${(Math.round((t.major - 0.95 * p) * 20) / 20).toFixed(2)}`);
}
// TST-PT NPTF(드라이실 — 실링제 없이 밀봉) 1/16–1
for (const [c, n, , dn, , , hn, tpi] of PIPE) {
  const l1 = dn < 10 ? 11 : dn < 17 ? 16 : dn < 27 ? 21 : 26, l = dn < 10 ? 56 : dn < 17 ? 64 : dn < 27 ? 82 : 95, sh = dn < 10 ? 8 : dn < 17 ? 12 : dn < 27 ? 16 : 20;
  push(rec('T', 'TST-PT', `NPTF${c}`, dn, l1, l, sh, dn < 10 ? 4 : 5, 0, 'tap-pipe', true, SRC_INCH), `NPTF ${n}-${c === '1' ? '11.5' : tpi === 28 ? 27 : tpi === 19 ? 18 : 14} (드라이실) · 테이퍼 1:16 · 하공 ⌀${hn}`);
}
// TST-EG STI(헬리코일) 유니파이 — EG #4-40 ~ 1/2 UNC·UNF (탭 외경 ≈ 호칭 + 1.3×피치, 하공 ≈ 호칭 + 0.3×피치)
for (const t of UNIFIED.filter(t => t.major <= 12.7)) {
  const tpi = parseInt(t.label.split('-')[1], 10), p = IN / tpi, maj = r2(t.major + 1.299 * p), hole = (Math.round((t.major + 0.3 * p) * 20) / 20).toFixed(2);
  for (const [v, sh2, use] of [['SP', 'tap-point', '관통'], ['CU', 'tap-spiral', '막힘']] as const) {
    push(rec('T', 'TST-EG', `EG${t.code}${v}`, maj, Math.round(maj * 2 + 4), maj <= 7 ? 63 : maj <= 14 ? 89 : 110, Math.max(4, Math.ceil(maj * 0.8)), maj <= 7 ? 3 : 4, 0, sh2, maj >= 7, SRC_IND), `EG ${t.label} (헬리코일용) · ${use} · 하공 ⌀${hole}`);
  }
}
// TSE-TM 관용 나사 밀(NPT·NPTF 겸용 · G/Rc) · 싱글 프로파일(한 산 — 피치 범위 공용) · STI 나사 밀
for (const [c, n, dg, dn, , , , tpi] of PIPE) {
  const cdN = r2(Math.min(16, Math.round(dn * 0.72 * 10) / 10)), cdG = r2(Math.min(16, Math.round(dg * 0.72 * 10) / 10));
  push(rec('E', 'TSE-TM', `NPT${c}`, cdN, dn < 17 ? 12 : 20, cdN <= 8 ? 63 : 83, Math.max(6, Math.ceil(cdN)), 4, 0, 'thread', cdN >= 6, SRC_INCH), `NPT·NPTF ${n} · 테이퍼 1:16 (${tpi === 28 ? 27 : tpi === 19 ? 18 : tpi === 14 ? 14 : 11.5}산)`);
  push(rec('E', 'TSE-TM', `G${c}`, cdG, dg < 17 ? 12 : 20, cdG <= 8 ? 63 : 83, Math.max(6, Math.ceil(cdG)), 4, 0, 'thread', cdG >= 6, SRC_IND), `G·Rc ${n} (${tpi}산) · 평행·테이퍼 겸용(경로로 테이퍼 가공)`);
}
for (const [cd, rng] of [[0.72, 'M1~M1.2 · 피치 0.25'], [1.15, 'M1.6~M1.8 · 피치 0.35'], [1.5, 'M2~M2.5 · 피치 0.4~0.45'], [2.3, 'M3~M4 · 피치 0.5~0.7'], [3.8, 'M5~M6 · 피치 0.8~1.0'], [6, 'M8~M10 · 피치 1.0~1.5'], [8, 'M12~M16 · 피치 1.5~2.0'], [12, 'M18~M24 · 피치 2.0~3.0']] as [number, string][]) {
  push(rec('E', 'TSE-TM', 'SG', cd, r2(cd * 3), cd <= 3 ? 40 : cd <= 6 ? 57 : 72, cd <= 3 ? 3 : Math.max(6, Math.ceil(cd)), cd <= 3 ? 3 : 4, 0, 'thread', false, SRC_WORLD), `싱글 프로파일(한 산) · ${rng} · 미터·유니파이 60° 공용`);
}
for (const [m, p] of [[3, 0.5], [4, 0.7], [5, 0.8], [6, 1.0], [8, 1.25], [10, 1.5], [12, 1.75]]) {
  const cd = r2(Math.round((m + 1.299 * p) * 0.72 * 10) / 10);
  push(rec('E', 'TSE-TM', `EGM${m}`, cd, Math.round(m * 2 + 4), cd <= 6 ? 57 : 72, Math.max(4, Math.ceil(cd)), 3, 0, 'thread', cd >= 6, SRC_IND), `EG M${m}×${p} (헬리코일 자리) 나사 밀 · 가공 깊이 2×D`);
}

// ════════════════════════ 7차 보강 (2026-12-06) — Roland·VHF·imes-icore·Amann Girrbach(덴탈) · Mikron · OSG · Scientific Cutting Tools · Hermann Bilz · Korloy · Sandvik · Iscar · Emuge · Dormer 대조 ════════════════════════
// TSE-DT 덴탈 CAD/CAM 밀링 버 — 재료 Z(지르코니아·다이아몬드 코팅)·P(PMMA·왁스)·T(티타늄·CoCr) × 생크 3(VHF·imes 소형·Amann Girrbach)·4(Roland DWX)·6(대형 금속 장비)
for (const [mat, nm, fl] of [['Z', '지르코니아용 · 다이아몬드 코팅 볼', 2], ['P', 'PMMA·왁스·PEEK용 · 1날 볼', 1], ['T', '티타늄·CoCr용 · 3날 볼', 3]] as [string, string, number][]) for (const sh of [3, 4, 6]) {
  if (mat === 'T' && sh === 4) continue;
  for (const d of [0.3, 0.5, 0.6, 1, 1.5, 2, 2.5, 3]) {
    if (d > sh) continue;
    push(rec('E', 'TSE-DT', `${mat}${sh}`, d, r2(Math.max(1, d * (d <= 1 ? 6 : 5))), sh === 3 ? 40 : 50, sh, fl, 0, 'ball', false, SRC_WORLD), `${nm} · 생크 ${sh} · ${sh === 3 ? 'VHF·imes-icore 소형·Amann Girrbach 계열' : sh === 4 ? 'Roland DWX 계열' : 'imes-icore 350i·650i 등 대형 장비'} · 전장·스톱링은 장비 기종에 맞춤`);
  }
}
// TSE-PM SAE J1926(ORB·O링 보스) 포트 밀 — 원호 보간으로 포트 자리 형상 가공. 코드 J2 = 튜브 -2·-3, J4 = -4~-6, J8 = -8·-10, J12 = -12~-32. key의 직경 = 커터 외경
for (const [c, dd, sh, rng] of [['J2', 6.35, 6.35, '-2 (5/16-24) · -3 (3/8-24)'], ['J4', 9.53, 9.53, '-4 (7/16-20) · -5 (1/2-20) · -6 (9/16-18)'], ['J8', 12.7, 12.7, '-8 (3/4-16) · -10 (7/8-14)'], ['J12', 19.05, 19.05, '-12 (1-1/16-12) ~ -32 (2-1/2-12)']] as [string, number, number, string][]) {
  push(rec('E', 'TSE-PM', c, dd, r2(dd * 1.2), dd <= 10 ? 63 : 89, sh, dd <= 10 ? 4 : 6, 0, 'portmill', dd >= 9, SRC_INCH), `SAE J1926 · 튜브 ${rng} · 원호 보간`);
}
// TSE-HL 헥사로브(별 구멍, ISO 10664) — 윤곽 마이크로 커터(HLM, 3.5×D·5×D) + 하공·120° 면취 복합 드릴(HLD). T6~T30
for (const [t, cd, b] of [[6, 0.3, 1.21], [8, 0.4, 1.66], [10, 0.5, 1.96], [15, 0.6, 2.35], [20, 0.7, 2.76], [25, 0.8, 3.16], [30, 1.0, 3.95]]) {
  for (const k of [3.5, 5]) push(rec('E', 'TSE-HL', `HLM${k === 5 ? 'L' : ''}`, cd, r2(cd * k), 40, 3, 3, 0, 'square', false, SRC_IND), `T${t} 윤곽 가공 · 유효 깊이 ${k}×D`);
  push(rec('E', 'TSE-HL', 'HLD', b, r2(b * 2), 40, b <= 3 ? 3 : 4, 2, 0, 'step', false, SRC_IND), `T${t} 하공 ⌀${b} + 120° 면취 한 번에`);
}
// TSE-TM 그 밖의 나사 규격 나사 밀 — BSW·BSF(영국 55°)·BA·Pg(전선관)·Tr(사다리꼴 30°)·ACME(29°)·UNEF·NPS/NPSF(평행 관용)
const XTH: [string, string, number][] = [
  ['BSW25', '1/4-20 BSW', 6.35], ['BSW31', '5/16-18 BSW', 7.94], ['BSW38', '3/8-16 BSW', 9.53], ['BSW44', '7/16-14 BSW', 11.11], ['BSW50', '1/2-12 BSW', 12.7], ['BSW63', '5/8-11 BSW', 15.88], ['BSW75', '3/4-10 BSW', 19.05],
  ['BSF25', '1/4-26 BSF', 6.35], ['BSF31', '5/16-22 BSF', 7.94], ['BSF38', '3/8-20 BSF', 9.53], ['BSF44', '7/16-18 BSF', 11.11], ['BSF50', '1/2-16 BSF', 12.7], ['BSF63', '5/8-14 BSF', 15.88], ['BSF75', '3/4-12 BSF', 19.05],
  ['BA0', '0BA (⌀6.0×1.0)', 6.0], ['BA2', '2BA (⌀4.7×0.81)', 4.7], ['BA4', '4BA (⌀3.6×0.66)', 3.6], ['BA6', '6BA (⌀2.8×0.53)', 2.8], ['BA8', '8BA (⌀2.2×0.43)', 2.2],
  ['PG7', 'Pg7 (⌀12.5 · 20산)', 12.5], ['PG9', 'Pg9 (⌀15.2 · 18산)', 15.2], ['PG11', 'Pg11 (⌀18.6 · 18산)', 18.6], ['PG13', 'Pg13.5 (⌀20.4 · 18산)', 20.4], ['PG16', 'Pg16 (⌀22.5 · 18산)', 22.5], ['PG21', 'Pg21 (⌀28.3 · 16산)', 28.3], ['PG29', 'Pg29 (⌀37.0 · 16산)', 37], ['PG36', 'Pg36 (⌀47.0 · 16산)', 47],
  ['TR10', 'Tr10×2', 10], ['TR12', 'Tr12×3', 12], ['TR14', 'Tr14×3', 14], ['TR16', 'Tr16×4', 16], ['TR20', 'Tr20×4', 20], ['TR24', 'Tr24×5', 24], ['TR28', 'Tr28×5', 28], ['TR32', 'Tr32×6', 32],
  ['AC25', '1/4-16 ACME', 6.35], ['AC38', '3/8-12 ACME', 9.53], ['AC50', '1/2-10 ACME', 12.7], ['AC63', '5/8-8 ACME', 15.88], ['AC75', '3/4-6 ACME', 19.05], ['AC100', '1-5 ACME', 25.4],
  ['UE25', '1/4-32 UNEF', 6.35], ['UE31', '5/16-32 UNEF', 7.94], ['UE38', '3/8-32 UNEF', 9.53], ['UE44', '7/16-28 UNEF', 11.11], ['UE50', '1/2-28 UNEF', 12.7], ['UE63', '5/8-24 UNEF', 15.88], ['UE75', '3/4-20 UNEF', 19.05],
  ['NPS18', 'NPS·NPSF 1/8-27 (평행)', 10.29], ['NPS14', 'NPS·NPSF 1/4-18 (평행)', 13.72], ['NPS38', 'NPS·NPSF 3/8-18 (평행)', 17.15], ['NPS12', 'NPS·NPSF 1/2-14 (평행)', 21.34], ['NPS34', 'NPS·NPSF 3/4-14 (평행)', 26.67],
];
for (const [code, label, major] of XTH) {
  const cd = r2(Math.min(16, Math.round(major * 0.7 * 10) / 10));
  push(rec('E', 'TSE-TM', code, cd, r2(Math.min(40, major * 1.5)), cd <= 6 ? 57 : cd <= 10 ? 72 : 92, Math.max(3, Math.ceil(cd)), cd < 3 ? 3 : 4, 0, 'thread', cd >= 6, SRC_IND), `${label} 내경 나사 밀 · 가공 깊이 1.5×D`);
}
// TSE-TP 러너 커터(금형 탕도 — 사다리꼴 단면) — 편측 10°·15°·20°·30° × 선단 ⌀2–8, 선단 R
for (const d of [2, 3, 3.5, 4, 5, 6, 8]) for (const a of [10, 15, 20, 30]) {
  push(rec('E', 'TSE-TP', `RN${a}`, d, Math.round(6 + d * 2), d <= 4 ? 60 : 75, Math.max(6, Math.ceil(d + (6 + d * 2) * Math.tan(a * Math.PI / 180) * 2)), 2, 0, 'taperball', false, SRC_WORLD), `러너(탕도) · 편측 ${a}° · 선단 ⌀${fmtW(d)} R${fmtW(d / 2)}`);
}
// TSD-CT 센터 드릴 R형(둥근 자리 — 심압대 정렬 오차에 강함)·B형(60° + 120° 보호 면취) — DIN 333
for (const [d, sh] of [[0.5, 3.15], [0.8, 3.15], [1, 3.15], [1.25, 3.15], [1.6, 4], [2, 5], [2.5, 6.3], [3.15, 8], [4, 10], [5, 12.5], [6.3, 16]] as [number, number][]) {
  push(rec('D', 'TSD-CT', 'CTR', d, r2(d * 1.3), Math.round(25 + d * 6), Math.ceil(sh), 2, 0, 'center60', false, SRC_IND), `DIN 333 R형 · 둥근 자리 · 몸통 ⌀${sh}`);
  if (d >= 1) push(rec('D', 'TSD-CT', 'CTB', d, r2(d * 1.3), Math.round(28 + d * 6), Math.ceil(sh * 1.25), 2, 0, 'center60', false, SRC_IND), `DIN 333 B형 · 60° + 120° 보호 면취 · 몸통 ⌀${r2(sh * 1.25)}`);
}
// TSR-BK 백 스폿페이싱(구멍 뒷면 볼트 자리) 바 — 구멍 ⌀3.4–9 통과 후 편심 이동, 자리 ⌀6.5–15
for (const [hole, sf] of [[3.4, 6.5], [4.5, 8], [5.5, 10], [6.6, 11], [9, 15]]) push(rec('R', 'TSR-BK', 'SPF', hole, r2(hole * 3), hole <= 5 ? 50 : 63, hole <= 5 ? 6 : 8, 1, 0, 'borer', hole >= 6, SRC_WORLD), `구멍 ⌀${hole} 통과 · 뒷면 자리 ⌀${sf} · 편심 진입`);
// TSR-GV 정면(페이스) 홈·풀 R 홈 — 최소 내경 ⌀6–12
for (const b of [6, 8, 10, 12]) for (const w of [1, 1.5, 2]) {
  const c = String(Math.round(w * 10)).padStart(2, '0');
  push(rec('R', 'TSR-GV', `FG${c}`, b, r2(w * 2.5), 50, b <= 8 ? 6 : 8, 1, 0, 'borer', true, SRC_WORLD), `정면(축 방향) 홈 · 최소 홈 지름 ⌀${b} · 홈 폭 ${fmtW(w)}`);
  push(rec('R', 'TSR-GV', `FR${c}`, b, r2(b * 2.5), 50, b <= 8 ? 6 : 8, 1, 0, 'borer', true, SRC_WORLD), `풀 R 홈(O링 자리) · 최소 내경 ⌀${b} · 홈 폭 ${fmtW(w)} (R${fmtW(w / 2)})`);
}

// TSE-CE 구리 전극 엔드밀(CrN 코팅 — 구리가 날에 들러붙지 않게) — 스퀘어 2날·볼·코너R, ⌀1–12 (2026-12-06 Mitsubishi CRN 계열 대조)
emLine('TSE-CE', [{ s: 'SQ2', fl: 2, shape: 'square', max: 12, inch: false }, { s: 'B2', fl: 2, shape: 'ball', max: 12, inch: false }, { s: 'CR2', fl: 2, shape: 'corner', min: 2, max: 12, inch: false }]);

// ════════════════════════ 8차 보강 (2026-12-06) — Seco·Walter·Iscar·OSG·KYOCERA SGS·YG-1·Helical·Garr·Hoffmann·MSC·McMaster·ZCC-CT·Emuge·Ingersoll·Valor 대조 ════════════════════════
// TSE-MF 초다날 피니셔(측면 정삭 전용) — 8·10·12날, 45° 헬릭스, 스퀘어·코너R0.5, 레귤러·롱, ⌀6–20
for (const d of [6, 8, 10, 12, 16, 20]) for (const fl of [8, 10, 12]) {
  if ((fl === 10 && d < 10) || (fl === 12 && d < 12)) continue;
  const m = emDims(d);
  for (const long of [false, true]) {
    const l1 = long ? Math.round(d * 4) : Math.round(d * 2.2), l = long ? Math.round(d * 4 + Math.max(50, d * 4)) : m.l;
    push(rec('E', 'TSE-MF', `F${fl}${long ? 'L' : ''}`, d, l1, l, m.sh, fl, 0, 'square', false, SRC_WORLD), `${fl}날 측면 정삭 · 45° 헬릭스${long ? ' · 롱(날 길이 4×D)' : ''}`);
    if (d >= 8) push(rec('E', 'TSE-MF', `F${fl}R${long ? 'L' : ''}`, d, l1, l, m.sh, fl, 0, 'corner', false, SRC_WORLD), `${fl}날 측면 정삭 · 코너 R0.5${long ? ' · 롱(날 길이 4×D)' : ''}`);
  }
}
// TSE-HP 사양 축 — 칩브레이커(칩을 잘게 끊는 노치) 5·6·7날 · 쿨런트 스루(날 사이로 절삭유 분출) 6날
for (const d of [6, 8, 10, 12, 16, 20, 25]) {
  const m = emDims(d);
  for (const fl of [5, 6, 7]) push(rec('E', 'TSE-HP', `CB${fl}`, d, Math.round(d * 2.5), m.l, m.sh, fl, 0, 'rougher', false, SRC_WORLD), `${fl}날 칩브레이커 · 가변 피치 · 코너 R${d <= 10 ? 0.5 : 1.0}`);
  push(rec('E', 'TSE-HP', 'CT6', d, Math.round(d * 2.5), m.l, m.sh, 6, 0, 'corner', true, SRC_WORLD), `6날 쿨런트 스루 · 칩브레이커 · 코너 R${d <= 10 ? 0.5 : 1.0} · 내열합금·SUS 깊은 포켓`);
}
// TSD-G 사양 축 — 스크루머신(스터브) 길이: 짧고 강성 높음. 미터 ⌀1–13(0.1) + 인치 분수·번호·문자 / 왼손(LH) 드릴 ⌀1–10
for (const d of range(1, 13, 0.1)) push(rec('D', 'TSD-G', 'STB', d, Math.max(6, Math.round(d * 2.5 + 3)), Math.round(d * 2.5 + 3 + Math.max(28, d * 3.2)), Math.max(3, Math.ceil(d)), 2, 2, 'point', false, SRC_IND), '스터브(스크루머신) 길이 · 135°');
for (const x of inchDrills(1.0, 12.7)) push(rec('D', 'TSD-G', 'STBI', x.mm, Math.max(6, Math.round(x.mm * 2.5 + 3)), Math.round(x.mm * 2.5 + 3 + Math.max(28, x.mm * 3.2)), Math.max(3, Math.ceil(x.mm)), 2, 2, 'point', false, SRC_INCH), `${x.label} · 스터브(스크루머신) 길이 · 135°`);
for (const d of range(1, 10, 0.5)) push(rec('D', 'TSD-G', 'LH', d, Math.round(d * 4 + 4), Math.round(d * 4 + 4 + Math.max(30, d * 3.5)), Math.max(3, Math.ceil(d)), 2, 3, 'point', false, SRC_WORLD), '왼손 절삭(주축 역회전용 — 자동선반·부러진 볼트 제거)');
// TSD-FB 플랫 보텀 카운터보어(스폿페이서) — 4날 · 원통 마진(구멍 벽을 깎지 않음) · 센터컷, ⌀1–25 + 롱리치
for (const d of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 11, 12, 14, 15, 16, 18, 20, 25]) {
  const m = emDims(d);
  push(rec('D', 'TSD-FB', 'SF4', d, r2(Math.max(2, d * 1.0)), m.l, m.sh, 4, 0, 'flat180', false, SRC_WORLD), '4날 플랫 보텀 카운터보어 · 원통 마진 · 센터컷');
  if (d >= 3 && d <= 16) push(rec('D', 'TSD-FB', 'SF4L', d, r2(d * 1.0), Math.round(m.l + d * 3), m.sh, 4, 0, 'flat180', false, SRC_WORLD), '4날 플랫 보텀 카운터보어 · 롱리치(목 3×D)');
}
// TSD-MC 세라믹·유리용 다이아몬드 코팅 마이크로 드릴 ⌀0.05–2.0
for (const d of [0.05, 0.08, 0.1, 0.15, 0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1, 1.2, 1.5, 2]) push(rec('D', 'TSD-MC', 'GL', d, r2(Math.max(0.3, d * 5)), 38, 3, 2, 5, 'point', false, SRC_WORLD), '세라믹·유리·석영용 · 다이아몬드 코팅');
// TSE-CV 볼록 R 커터(공구 날이 볼록 → 가공물에 반원 홈) — R0.5–R4, 목 릴리프
for (const r of [0.5, 0.8, 1, 1.2, 1.5, 2, 2.5, 3, 4]) push(rec('E', 'TSE-CV', 'VX', r, r2(r * 2), r <= 2 ? 57 : 75, r <= 1.5 ? 6 : r <= 3 ? 10 : 16, 4, 0, 'concave', false, SRC_WORLD), `볼록 R${fmtW(r)} · 반원 홈(폭 ${fmtW(r * 2)}) 성형 · 목 릴리프`);
// TSR-BB 역선삭(백턴) 바 — 스위스형 자동선반 뒷면 가공, 최소 내경 ⌀4–8
for (const d of [4, 5, 6, 7, 8]) push(rec('R', 'TSR-BB', 'BT', d, r2(d * 3), 50, d <= 5 ? 5 : d <= 6 ? 6 : 7, 1, 3, 'borer', true, SRC_WORLD), `역선삭(백턴) · 최소 내경 ⌀${d} · 날끝 R0.1`);
// TST-ST 전용 탭 — HD: 고경도강 HRC 50~63 전용(6HX) / CI: 주철·알루미늄 다이캐스트 전용(대유량 오일홀, 6HX). M3–M12
for (const t of METRIC.filter(t => t.major >= 3 && t.major <= 12 && Number.isInteger(t.major))) {
  const base = [Math.round(t.major * 2 + 4), t.major <= 3 ? 46 : t.major <= 6 ? 63 : 89, Math.max(3, Math.ceil(t.major * 0.8))] as const;
  push(rec('T', 'TST-ST', `${t.code}HD`, t.major, base[0], base[1], base[2], t.major <= 6 ? 4 : 5, 0, 'tap-straight', false, SRC_IND), `${t.label}${t.pitch} · 고경도강 HRC 50~63 전용 · 6HX · 하공 ⌀${r2(t.tap + (t.major <= 6 ? 0.1 : 0.2))} (일반보다 크게)`);
  if (t.major >= 4) push(rec('T', 'TST-ST', `${t.code}CI`, t.major, base[0], base[1], base[2], t.major <= 6 ? 3 : 4, 0, 'tap-straight', true, SRC_IND), `${t.label}${t.pitch} · 주철·알루미늄 다이캐스트 전용 · 대유량 오일홀 · 6HX · 하공 ⌀${t.tap}`);
}
// TSE-TM — MJ·UNJ(항공 · 골 R 관리) 내경 나사 밀 / 외경 나사 밀(피치별 · 수나사 가공)
for (const t of METRIC.filter(t => t.major >= 3 && t.major <= 12 && Number.isInteger(t.major))) {
  const cd = r2(Math.round(t.major * 0.72 * 10) / 10);
  push(rec('E', 'TSE-TM', `MJ${t.major}`, cd, r2(t.major * 2), cd <= 6 ? 57 : 72, Math.max(3, Math.ceil(cd)), cd < 3 ? 3 : 4, 0, 'thread', cd >= 6, SRC_IND), `MJ${t.major}${t.pitch} (항공 · 골 R) 내경 나사 밀 · 2×D`);
}
for (const t of UNIFIED.filter(t => t.major <= 12.7)) {
  const cd = r2(Math.round(t.major * 0.72 * 10) / 10), j = t.code.replace(/^U/, 'J');
  push(rec('E', 'TSE-TM', j, cd, r2(t.major * 2), cd <= 6 ? 57 : 72, Math.max(3, Math.ceil(cd)), cd < 3 ? 3 : 4, 0, 'thread', cd >= 6, SRC_INCH), `${t.label.replace('UNC', 'UNJC').replace('UNF', 'UNJF')} (항공 · 골 R) 내경 나사 밀 · 2×D`);
}
for (const p of [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3]) { const cd = p <= 1 ? 10 : p <= 2 ? 12 : 16; push(rec('E', 'TSE-TM', `EXP${String(Math.round(p * 100)).padStart(3, '0')}`, cd, Math.round(cd * 2), cd <= 10 ? 72 : cd <= 12 ? 83 : 92, cd, 4, 0, 'thread', true, SRC_IND), `외경(수나사) 나사 밀 · 미터 피치 ${p} · 지름 무관 공용`); }
for (const tpi of [32, 28, 24, 20, 18, 16, 14, 13, 12]) { const cd = tpi >= 20 ? 9.53 : 12.7; push(rec('E', 'TSE-TM', `EXT${tpi}`, cd, Math.round(cd * 2), cd <= 10 ? 72 : 83, cd, 4, 0, 'thread', true, SRC_INCH), `외경(수나사) 나사 밀 · ${tpi}산(UN·UNJ 60°) · 지름 무관 공용`); }

// ════════════════════════ 9차 (2026-12-06) — 1~5차 조사 중 미반영분 정리 ════════════════════════
// TSE-MC 인치 소수 지름 마이크로 엔드밀 .005"–.060" (스퀘어·볼 2날, 생크 1/8")
for (const th of [5, 6, 7, 8, 9, 10, 12, 15, 20, 25, 30, 31, 35, 40, 45, 47, 50, 55, 60]) { const mm = r2(th / 1000 * IN);
  for (const [sfx, shp] of [['SQI', 'square'], ['BI', 'ball']] as const) push(rec('E', 'TSE-MC', sfx, mm, r2(Math.max(0.05, mm * 1.5)), 38, 3.175, 2, 0, shp, false, SRC_INCH), `.${String(th).padStart(3, '0')}" · 생크 1/8"`);
}
// TSE-HP 넥 릴리프(목을 가늘게 — 깊은 벽 간섭 회피) 7날, 목 길이 3×D
for (const d of [6, 8, 10, 12, 16, 20]) { const m = emDims(d); push(rec('E', 'TSE-HP', 'RN7', d, Math.round(d * 1.5), Math.round(m.l + d * 2), m.sh, 7, 0, 'corner', false, SRC_WORLD), `7날 칩브레이커 · 넥 릴리프(목 ⌀${r2(d - 0.4)} × 3×D) · 코너 R${d <= 10 ? 0.5 : 1.0}`); }
// TSE-CE DLC 코팅(구리·황동·알루미늄 겸용) 스퀘어 2날·볼
emLine('TSE-CE', [{ s: 'DSQ2', fl: 2, shape: 'square', max: 12, inch: false }, { s: 'DB2', fl: 2, shape: 'ball', max: 12, inch: false }]);
// TSE-DC 초경·세라믹 소결체 직접 가공용 다이아몬드 코팅 볼·코너R ⌀0.2–6
for (const d of [0.2, 0.3, 0.5, 0.8, 1, 1.5, 2, 3, 4, 6]) for (const [sfx, shp, nm] of [['HMB', 'ball', '볼'], ['HMR', 'corner', '코너R']] as const) push(rec('E', 'TSE-DC', sfx, d, r2(d * 1.0), 50, d <= 3 ? 4 : 6, 2, 0, shp, false, SRC_WORLD), `초경(소결체)·세라믹 직접 가공 · 다이아몬드 코팅 ${nm}`);
// TSE-CH 교차 구멍·뒷면 디버링 밀(앞뒤 90° 날, 목 가늘게) ⌀1–12
for (const d of [1, 1.5, 2, 3, 4, 5, 6, 8, 10, 12]) push(rec('E', 'TSE-CH', 'BD', d, r2(d * 0.5), d <= 6 ? 50 : 63, Math.max(3, d), d < 3 ? 2 : 4, 0, 'chamfer', false, SRC_WORLD), `교차 구멍·뒷면 디버링 · 목 ⌀${r2(d * 0.6)} × 3×D`);
// UNJ(항공 인치 · 골 R) 탭 — #4 ~ 1/2, 포인트·스파이럴
for (const t of UNIFIED.filter(t => t.major >= 2.8 && t.major <= 12.7)) for (const [std, shape, use] of [['TST-SP', 'tap-point', '관통'], ['TST-CU', 'tap-spiral', '막힘']] as const) {
  push(rec('T', std, t.code.replace(/^U/, 'J'), t.major, Math.round(t.major * 2 + 4), t.major <= 3 ? 46 : t.major <= 6 ? 63 : 89, Math.max(3, Math.ceil(t.major * 0.8)), t.major <= 6 ? 3 : 4, 0, shape, t.major >= 6, SRC_INCH), `${t.label.replace('UNC', 'UNJC').replace('UNF', 'UNJF')} (항공 · 골 R · 3B) · ${use} · 하공 ⌀${r2(t.tap + 0.1)}`);
}

// ════════════════════════ 제조사(OEM) 게시 치수 반영 (2026-12-06) ════════════════════════
// 제조사 홈페이지 드릴 사이즈표 16종을 읽어, 같은 형식·같은 지름의 품번은 DIN 참고치 대신 제조사 표준 치수로 바꾼다(verified = true).
// 제조사 표에 없는 지름·길이 계열은 기존 참고치 그대로 둔다. 표에서 앞뒤 흐름과 맞지 않는 값(오기 의심)은 반영하지 않았다.
const SRC_MAKER = '제조사 표준 치수';
type Rng = [number, number, number, number, number?]; // [지름 하한(포함), 지름 상한(포함), L1, L, 생크?]
const MAKER_RANGES: Record<string, Rng[]> = {
  'TSD-G|3D': [[3, 3.5, 15, 55, 4], [3.6, 4, 20, 55, 4], [4.1, 5, 27, 62, 5], [5.1, 6, 31, 66, 6], [6.1, 7, 37, 74, 7], [7.1, 8, 41, 79, 8], [8.1, 9, 45, 84, 9], [9.1, 10, 48, 89, 10], [10.1, 11, 50, 95, 11], [11.1, 12, 57, 102, 12], [12.1, 13, 57, 102, 13], [13.1, 14, 59, 107, 14], [14.1, 15, 62, 111, 15], [15.1, 16, 64, 115, 16], [16.1, 17, 66, 119, 17], [17.1, 18, 69, 123, 18], [18.1, 19, 71, 127, 19], [19.1, 20, 75, 131, 20]],
  'TSD-G|5D': [[3, 4, 30, 75, 4], [4.1, 5, 40, 80, 5], [5.1, 6, 45, 80, 6], [6.1, 7, 48, 83, 7], [7.1, 8, 53, 90, 8], [8.1, 9, 59, 98, 9], [9.1, 10, 63, 105, 10], [10.1, 11, 68, 110, 11], [11.1, 12, 75, 120, 12], [12.1, 13, 85, 137, 13], [13.1, 14, 91, 147, 14], [14.1, 15, 95, 153, 15], [15.1, 16, 99, 160, 16], [16.1, 17, 107, 160, 17], [17.1, 18, 107, 160, 18], [18.1, 19, 107, 160, 19], [19.1, 20, 107, 160, 20]],
  'TSD-HF|3DC': [[5, 5, 28, 62, 6], [5.1, 6, 28, 66, 6], [6.1, 7, 34, 74, 8], [7.1, 8, 41, 79, 8], [8.1, 9, 47, 84, 10], [9.1, 10, 47, 89, 10], [10.1, 11, 55, 95, 12], [11.1, 12, 55, 102, 12], [12.1, 12.9, 60, 102, 14], [13, 14, 60, 107, 14], [14.1, 15, 65, 111, 16], [15.1, 16, 65, 115, 16], [16.1, 17, 73, 119, 18], [17.1, 18, 73, 123, 18], [18.1, 19, 79, 127, 20], [19.1, 20, 79, 131, 20]],
  'TSD-HF|5DC': [[5, 6, 44, 80, 6], [6.1, 7, 53, 83, 8], [7.1, 8, 53, 90, 8], [8.1, 9, 61, 98, 10], [9.1, 10, 61, 105, 10], [10.1, 11, 71, 110, 12], [11.1, 12, 71, 120, 12], [12.1, 13, 77, 137, 14], [13.1, 14, 77, 147, 14], [14.1, 15, 83, 153, 16], [15.1, 16, 83, 160, 16], [16.1, 18, 93, 160, 18], [18.1, 20, 101, 160, 20]],
  'TSD-AL|3D': [[1, 1.4, 10, 32], [1.5, 1.9, 13, 35], [2, 2.4, 18, 40], [2.5, 2.9, 22, 45], [3, 3.2, 25, 50], [3.3, 3.5, 28, 50], [3.6, 4, 30, 55], [4.1, 4.5, 34, 60], [4.6, 5.5, 38, 65], [5.6, 5.6, 40, 65], [5.7, 6.5, 40, 75], [6.6, 7.5, 46, 80], [7.6, 8.5, 50, 85], [8.6, 9.5, 50, 95], [9.6, 10, 50, 100], [10.1, 11, 60, 115], [11.1, 12, 65, 120], [12.1, 13, 65, 125]],
  'TSD-AL|5D': [[1, 1.4, 15, 45], [1.5, 1.9, 20, 55], [2, 2.4, 30, 70], [2.5, 2.5, 40, 70], [2.6, 2.9, 40, 75], [3, 3.4, 45, 75], [3.5, 3.5, 50, 75], [3.6, 3.9, 50, 85], [4, 4.4, 55, 90], [4.5, 4.5, 60, 90], [4.6, 5, 60, 95], [5.1, 5.4, 60, 100], [5.5, 5.5, 65, 100], [5.6, 6, 65, 105], [6.1, 6.4, 65, 110], [6.5, 6.9, 70, 110], [7, 7, 75, 110], [7.1, 7.4, 75, 115], [7.5, 7.5, 80, 115], [7.6, 8, 80, 120], [8.1, 8.4, 80, 130], [8.5, 9, 85, 130], [9.1, 9.4, 85, 135], [9.5, 10, 90, 135]],
};
type Pt = [number, number, number, number]; // [지름, L1, L, 생크] — 제조사 표의 해당 지름에만 반영
const PM5: Pt[] = [[4, 38, 74, 6], [4.5, 41, 81, 6], [5, 41, 81, 6], [5.5, 45, 88, 6], [6, 45, 88, 6], [6.5, 53, 99, 7], [7, 53, 99, 7], [7.5, 60, 106, 8], [8, 60, 106, 8], [8.5, 65, 110, 9], [9, 65, 110, 9], [9.5, 74, 119, 10], [10, 74, 119, 10], [10.5, 80, 125, 11], [11, 80, 125, 11], [11.5, 88, 133, 12], [12, 88, 133, 12], [12.5, 92, 137, 13], [13, 92, 137, 13], [13.5, 95, 142, 14], [14, 95, 142, 14], [14.5, 100, 148, 15], [15, 100, 148, 15], [15.5, 102, 152, 16], [16, 102, 152, 16]];
const MAKER_POINTS: Record<string, Pt[]> = {
  'TSD-G|3DC': [[5.5, 34, 66, 6], [6, 34, 66, 6], [6.5, 40, 74, 7], [7, 40, 74, 7], [7.5, 44, 79, 8], [8, 44, 79, 8], [8.5, 48, 84, 9], [9, 48, 84, 9], [9.5, 51, 89, 10], [10, 51, 89, 10], [10.5, 53, 95, 11], [11, 53, 95, 11], [11.5, 60, 102, 12], [12, 60, 102, 12], [12.5, 60, 102, 13], [13, 60, 102, 13], [13.5, 62, 107, 14], [14, 62, 107, 14], [14.5, 65, 111, 15], [15, 65, 111, 15], [15.5, 67, 115, 16], [16, 67, 115, 16]],
  'TSD-PR|5DC': PM5,
  'TSD-C|90': [[3, 10, 54, 3], [4, 10, 54, 4], [5, 10, 65, 5], [6, 13, 76, 6], [8, 23, 82, 8], [10, 24, 90, 10], [12, 24, 90, 12], [16, 29, 90, 16], [20, 35, 107, 20]],
  'TSD-CT|60': [[1, 1, 40, 4], [2, 2, 45, 6], [2.5, 2.5, 54, 6], [4, 4.5, 65, 8], [5, 5.5, 65, 10]],
  'TSD-DH|10DC': [[3, 39, 90, 3], [3.5, 46, 97, 4], [6, 78, 133, 6], [7, 91, 147, 7], [8, 104, 161, 8], [9, 117, 175, 9], [10, 130, 188, 10], [11, 143, 207, 11], [12, 156, 221, 12], [13, 169, 235, 13], [14, 182, 249, 14]],
  'TSD-DH|15DC': [[3.5, 63, 114, 4], [4, 72, 123, 4], [4.5, 81, 134, 5], [5, 90, 143, 5], [5.5, 99, 154, 6], [7, 126, 182, 7], [8, 144, 201, 8], [9, 162, 220, 9], [11, 198, 262, 11], [12, 216, 281, 12]],
  'TSD-DH|20DC': [[3, 69, 120, 3], [3.5, 81, 132, 4], [4, 92, 143, 4], [5.5, 127, 182, 6], [6, 138, 193, 6], [7, 161, 217, 7], [8, 184, 241, 8], [9, 207, 265, 9], [10, 230, 288, 10], [12, 276, 341, 12]],
  'TSD-ST|M6': [[5, 15, 79, 8]], 'TSD-ST|M10': [[8.5, 26, 102, 12]], 'TSD-ST|M14': [[12, 36, 124, 16]],
};
MAKER_POINTS['TSD-C|120'] = MAKER_POINTS['TSD-C|90'];
// 제조사 범용 엔드밀(AlTiN 코팅) — 스퀘어 4날·2날, 볼 2날 ⌀1~12
MAKER_POINTS['TSE-G|SQ4'] = [[1, 2.5, 54, 6], [1.5, 4, 54, 6], [2, 6, 54, 6], [2.5, 7, 54, 6], [3, 8, 65, 6], [3.5, 9, 65, 6], [4, 10, 65, 6], [4.5, 15, 65, 6], [5, 13, 65, 6], [5.5, 15, 65, 6], [6, 15, 65, 6], [6.5, 20, 65, 8], [7, 18, 65, 8], [7.5, 20, 65, 8], [8, 19, 65, 8], [8.5, 25, 76, 10], [9, 22, 76, 10], [9.5, 25, 76, 10], [10, 25, 76, 10], [10.5, 30, 82, 12], [11, 30, 82, 12], [11.5, 30, 82, 12], [12, 30, 82, 12]];
MAKER_POINTS['TSE-G|SQ2'] = [[1, 2.5, 45, 6], [1.5, 4, 54, 6], [2, 6, 54, 6], [2.5, 7, 54, 6], [3, 8, 65, 6], [3.5, 9, 65, 6], [4, 10, 65, 6], [4.5, 15, 65, 6], [5, 13, 65, 6], [5.5, 15, 65, 6], [6, 15, 65, 6], [6.5, 20, 65, 8], [7, 18, 65, 8], [7.5, 20, 65, 8], [8, 19, 65, 8], [8.5, 25, 76, 10], [9, 22, 76, 10], [9.5, 25, 76, 10], [10, 25, 76, 10], [10.5, 30, 82, 12], [11, 28, 82, 12], [11.5, 30, 82, 12], [12, 30, 82, 12]];
// 제조사 고경도(Si 계열 코팅)·SUS·난삭재·알루미늄 엔드밀, 스트레이트·헬리컬 리머 — 같은 지름에 길이가 여럿이면 표의 첫 번째(표준 길이)를 쓴다
MAKER_POINTS['TSE-H|SQ4'] = [[1, 2.5, 45, 4], [1.5, 4, 45, 4], [2, 6, 45, 4], [2.5, 8, 45, 4], [3, 10, 50, 4], [3.5, 10, 50, 6], [4, 12, 50, 4], [5, 15, 50, 6], [6, 15, 50, 6], [7, 20, 65, 8], [8, 20, 65, 8], [10, 25, 70, 10], [12, 30, 80, 12]];
MAKER_POINTS['TSE-H|B2'] = [[1, 2, 50, 4], [1.5, 4, 50, 4], [2, 5, 50, 4], [2.5, 6, 60, 6], [3, 8, 60, 4], [3.5, 8, 60, 6], [4, 8, 60, 4], [4.5, 10, 70, 6], [5, 10, 80, 6], [5.5, 12, 80, 6], [6, 12, 75, 6], [7, 14, 100, 8], [8, 14, 75, 8], [9, 18, 100, 10], [10, 18, 75, 10], [12, 22, 80, 12]];
MAKER_POINTS['TSE-S|SQ4'] = [[1, 2.5, 50, 6], [1.5, 4, 50, 6], [2, 6, 50, 6], [2.5, 7, 50, 6], [3, 8, 55, 6], [3.5, 10, 55, 6], [4, 10, 55, 6], [4.5, 12, 55, 6], [5, 15, 55, 6], [5.5, 15, 60, 6], [6, 13, 60, 6], [6.5, 15, 60, 8], [7, 16, 70, 8], [8, 16, 70, 8], [8.5, 20, 70, 10], [9, 19, 70, 10], [10, 22, 70, 10], [12, 26, 80, 12], [14, 26, 90, 14], [16, 32, 100, 16], [20, 38, 100, 20]];
MAKER_POINTS['TSE-NT|SQ4'] = [[3, 8, 50, 6], [4, 10, 50, 6], [5, 15, 60, 6], [6, 15, 60, 6], [8, 20, 70, 8], [10, 25, 75, 10], [12, 30, 80, 12], [16, 40, 100, 16], [20, 45, 100, 20]];
MAKER_POINTS['TSE-AL|SQ3'] = [[2, 6, 54, 6], [3, 10, 54, 6], [4, 12, 65, 6], [5, 15, 65, 6], [6, 15, 65, 6], [8, 20, 65, 8], [10, 25, 76, 10], [12, 30, 82, 12]];
MAKER_POINTS['TSR-ST|H7'] = [[2, 20, 54, 4], [2.5, 22, 54, 4], [3, 25, 65, 4], [3.5, 28, 65, 4], [4, 28, 76, 4], [4.5, 28, 76, 6], [5, 32, 82, 6], [5.5, 32, 82, 6], [6, 32, 82, 6], [6.5, 35, 82, 8], [7, 35, 82, 8], [7.5, 35, 90, 8], [8, 40, 90, 8], [8.5, 40, 90, 10], [9, 40, 90, 10], [9.5, 40, 107, 10], [10, 45, 107, 10], [10.5, 45, 107, 12], [11, 45, 107, 12], [11.5, 45, 107, 12], [12, 50, 107, 12], [12.5, 50, 107, 14], [13, 50, 107, 14]];
MAKER_POINTS['TSR-HX|H7'] = [[1, 6, 54, 4], [1.5, 9, 54, 4], [2, 12, 54, 4], [2.5, 16, 65, 4], [3, 17, 65, 4], [3.5, 20, 76, 4], [4, 21, 76, 4], [4.5, 23, 82, 6], [5, 26, 90, 6], [5.5, 26, 90, 6], [6, 26, 90, 6], [6.5, 28, 107, 8], [7, 31, 107, 8], [7.5, 31, 107, 8], [8, 33, 117, 8], [8.5, 33, 117, 10], [9, 36, 125, 10], [9.5, 36, 125, 10], [10, 38, 133, 10], [10.5, 38, 133, 12], [11, 41, 142, 12], [11.5, 41, 142, 12], [12, 41, 151, 12]];
MAKER_POINTS['TSD-G|5DC'] = [[5, 39, 81, 6], [5.5, 43, 88, 6], [6, 43, 88, 6], [6.5, 47, 99, 7], [7, 52, 99, 7], [7.5, 52, 106, 8], [8, 56, 106, 8], [8.5, 56, 112, 9], [9, 61, 112, 9], [9.5, 61, 119, 10], [10, 65, 119, 10], [10.5, 65, 125, 11], [11, 71, 125, 11], [11.5, 71, 133, 12], [12, 76, 133, 12], [12.5, 76, 137, 13], [13, 76, 137, 13], [13.5, 80, 142, 14], [14, 80, 142, 14], [14.5, 83, 148, 15], [15, 83, 148, 15], [15.5, 85, 152, 16], [16, 85, 152, 16]];
// 코너R은 R 값과 무관하게 지름별 치수가 같다 — 접두(PREFIX)로 맞춘다
const MAKER_PREFIX: Record<string, Pt[]> = {
  'TSE-H|CR4R': [[1, 2.5, 45, 4], [1.5, 4, 45, 4], [2, 6, 45, 4], [2.5, 6, 50, 4], [3, 8, 60, 6], [4, 10, 70, 6], [5, 13, 75, 6], [6, 13, 90, 6], [8, 19, 100, 8], [10, 22, 100, 10], [12, 26, 110, 12]],
  'TSE-S|CR4R': [[2, 6, 50, 6], [2.5, 7, 50, 6], [3, 8, 55, 6], [4, 10, 55, 6], [5, 15, 60, 6], [6, 15, 60, 6], [7, 16, 65, 8], [8, 20, 70, 8], [9, 19, 70, 10], [10, 25, 75, 10], [12, 30, 80, 12], [14, 26, 90, 14], [16, 32, 100, 16], [18, 32, 100, 18], [20, 38, 100, 20]],
  'TSE-G|CR4R': [[2, 5, 54, 6], [2.5, 7, 65, 6], [3, 8, 65, 6], [4, 10, 76, 6], [5, 13, 82, 6], [6, 15, 82, 6], [7, 18, 90, 8], [8, 20, 102, 8], [10, 25, 102, 10], [11, 28, 107, 12], [12, 30, 107, 12]],
  'TSE-NT|CR4R': [[3, 8, 50, 6], [4, 10, 50, 6], [5, 15, 60, 6], [6, 15, 60, 6], [8, 20, 70, 8], [10, 25, 75, 10], [12, 30, 80, 12], [16, 40, 100, 16], [20, 45, 100, 20]],
};
// 제조사 표에만 있던 형식 추가 — 난삭재 5날(스퀘어·코너R), SUS 4날 볼, 고경도 4날 볼, 범용 황삭(20° 로우 헬릭스)
for (const [d, l1, l, sh] of [[6, 13, 60, 6], [8, 19, 60, 8], [10, 22, 70, 10], [12, 26, 80, 12], [16, 36, 90, 16], [20, 44, 100, 20]] as Pt[]) push(rec('E', 'TSE-NT', 'SQ5', d, l1, l, sh, 5, 0, 'square', false, SRC_MAKER), '5날 · 부등분할(떨림 억제) · 티타늄·인코넬');
for (const [d, l1, l, sh, r] of [[6, 10, 60, 6, 0.5], [8, 12, 60, 8, 0.5], [10, 14, 65, 10, 0.5], [12, 16, 70, 12, 0.5], [16, 22, 80, 16, 1]] as [number, number, number, number, number][]) push(rec('E', 'TSE-NT', `CR5R${String(Math.round(r * 100)).padStart(3, '0')}`, d, l1, l, sh, 5, 0, 'corner', false, SRC_MAKER), `5날 코너 R${r} · 부등분할 · 티타늄·인코넬`);
for (const [d, l1, l, sh] of [[3, 8, 60, 6], [4, 8, 70, 6], [5, 12, 80, 6], [6, 12, 90, 6], [8, 16, 100, 8], [10, 20, 100, 10], [12, 25, 100, 12], [16, 30, 100, 16], [20, 38, 100, 20]] as Pt[]) push(rec('E', 'TSE-S', 'B4', d, l1, l, sh, 4, 0, 'ball', false, SRC_MAKER), '4날 볼 · 스테인리스');
for (const [d, l1, l, sh] of [[1, 2, 50, 6], [1.5, 4, 50, 6], [2, 5, 60, 6], [3, 8, 60, 6], [4, 8, 70, 6], [5, 10, 80, 6], [6, 12, 90, 6], [8, 14, 100, 8], [10, 18, 100, 10], [12, 22, 110, 12]] as Pt[]) push(rec('E', 'TSE-H', 'B4', d, l1, l, sh, 4, 0, 'ball', false, SRC_MAKER), '4날 볼 · 고경도강 · Si 계열 코팅');
for (const [d, l1, l, sh] of [[3, 8, 54, 6], [4, 10, 54, 6], [5, 13, 54, 6], [6, 15, 65, 6], [7, 18, 76, 8], [8, 20, 76, 8], [9, 22, 76, 10], [10, 25, 76, 10], [11, 27, 82, 12], [12, 30, 82, 12], [13, 35, 107, 14], [14, 35, 107, 14], [16, 40, 107, 16], [18, 40, 107, 18], [20, 50, 107, 20]] as Pt[]) { const f = d <= 4 ? 3 : d <= 12 ? 4 : 5; push(rec('E', 'TSE-G', 'RH', d, d === 20 ? 45 : l1, l, sh, f, 0, 'rougher', false, SRC_MAKER), `황삭(라핑) ${f}날 · 20° 로우 헬릭스 · HRC 55 이하 강`); }
// ── 제조사 엔드밀 대조 3차 (2026-12-06): 리브(롱넥)·황삭·다이아몬드·V커트·이중 선단각 드릴 ──
MAKER_PREFIX['TSE-G|CR2R'] = [[1, 2, 54, 6], [1.5, 3, 54, 6], [2, 5, 54, 6], [2.5, 7, 65, 6], [3, 8, 65, 6], [3.5, 9, 76, 6], [4, 10, 76, 6], [4.5, 12, 82, 6], [5, 13, 82, 6], [5.5, 14, 82, 6], [6, 15, 82, 6], [7, 18, 90, 8], [8, 20, 102, 8], [10, 25, 102, 10], [11, 28, 107, 12], [12, 30, 107, 12]];
MAKER_POINTS['TSE-DC|SQ2'] = [[1, 3, 54, 4], [1.5, 4, 54, 4], [2, 6, 65, 4], [2.5, 8, 65, 4], [3, 10, 65, 6], [4, 12, 65, 6], [5, 15, 65, 6], [6, 15, 76, 6], [8, 20, 76, 8], [10, 20, 76, 10], [12, 26, 82, 12]];
MAKER_POINTS['TSE-DC|B2'] = [[1, 3, 54, 4], [1.5, 5, 54, 4], [2, 7, 65, 4], [3, 10, 65, 6], [4, 12, 76, 4], [5, 20, 90, 6], [6, 20, 90, 6], [8, 20, 107, 8], [10, 20, 107, 10], [12, 20, 107, 12]];
MAKER_POINTS['TSE-CH|90'] = [[3, 6, 50, 6], [4, 8, 50, 6], [5, 8, 50, 6], [6, 9, 60, 6], [8, 12, 70, 8], [10, 15, 70, 10], [12, 18, 75, 12], [16, 24, 80, 16], [20, 30, 100, 20]];
// 리브(깊은 홈) 엔드밀 — 유효길이(목까지 들어가는 깊이)를 mm로 적는 제조사 방식: 타입 뒤 E(유효길이). 예 TSE-LN-SQ2E16-02.0
type Rib = [number, number, number, [number, number][]]; // [지름, 날 길이, 자루, [유효길이, 전장][]]
const ev = (ls: number[], l: number): [number, number][] => ls.map(x => [x, l]);
const RIB2: Rib[] = [
  [1, 2, 4, ev([4, 6, 8, 10, 12, 14, 16, 18, 20], 54)], [1.2, 2, 4, ev([6, 8, 10, 12, 16], 54)], [1.5, 2.5, 4, ev([6, 8, 10, 12, 14, 16, 18, 20], 54)],
  [2, 3, 4, [...ev([8, 10, 12, 16, 20], 54), [25, 65], [30, 76]]], [2.5, 4, 4, ev([10, 12, 16, 20], 54)],
  [3, 4.5, 6, [...ev([10, 12, 16], 54), ...ev([20, 25], 65), ...ev([30, 35], 76), [40, 82]]], [4, 6, 6, [...ev([12, 16], 54), ...ev([20, 25], 65), ...ev([30, 35], 76), [40, 82]]],
  [5, 8, 6, [[30, 90]]], [6, 9, 6, [[20, 82], [30, 102]]], [8, 12, 8, [[30, 82], [40, 102]]], [10, 15, 10, [[35, 82], [45, 102]]], [12, 18, 12, [[40, 102], [50, 120]]],
];
const RIB4: Rib[] = [[2, 3, 4, ev([8, 10, 12, 16, 20], 54)], [3, 4.5, 6, [...ev([10, 12, 16], 54), [20, 65]]], [4, 6, 6, [...ev([12, 16], 54), ...ev([20, 25], 65)]], ...RIB2.filter(r => r[0] >= 5)];
for (const [fl, tbl] of [[2, RIB2], [4, RIB4]] as [number, Rib[]][]) for (const [d, l1, sh, es] of tbl) for (const [e, l] of es) push(rec('E', 'TSE-LN', `SQ${fl}E${e}`, d, l1, l, sh, fl, 0, 'square', false, SRC_MAKER), `리브 ${fl}날 · 유효길이 ${e} · AlTiN 코팅`);
const RIBC: [number, number, number, number[], [number, number][]][] = [ // [지름, 날 길이, 자루, R 목록, [유효길이, 전장][]]
  [1, 2, 4, [0.05, 0.1, 0.2, 0.3], ev([4, 6, 8, 10], 54)], [1.2, 2, 4, [0.1, 0.2, 0.3], ev([6, 8, 10], 54)], [1.5, 2.5, 4, [0.05, 0.1, 0.2, 0.3, 0.5], ev([6, 8, 10, 12], 54)],
  [2, 3, 4, [0.1, 0.2, 0.3, 0.5], ev([8, 10, 12, 16, 20], 54)], [2.5, 4, 4, [0.2, 0.3, 0.5], ev([10, 12, 16], 54)],
  [3, 4.5, 6, [0.1, 0.2, 0.3, 0.5, 1], [...ev([10, 12, 16], 54), [20, 65]]], [4, 6, 6, [0.1, 0.2, 0.3, 0.5, 1], [...ev([12, 16], 54), ...ev([20, 25], 65)]],
  [6, 9, 6, [0.2, 0.3, 0.5, 1], ev([15, 20], 65)], [6, 9, 6, [1.5, 2], ev([15], 65)], [8, 12, 8, [0.3, 0.5, 1, 1.5], ev([20], 65)], [10, 15, 10, [0.3, 0.5, 1, 1.5, 2], ev([25], 76)], [12, 18, 12, [0.5, 1, 1.5, 2], ev([30], 82)],
];
for (const [d, l1, sh, rs, es] of RIBC) for (const r of rs) for (const [e, l] of es) push(rec('E', 'TSE-LN', `CR2${rCode(r)}E${e}`, d, l1, l, sh, 2, 0, 'corner', false, SRC_MAKER), `리브 2날 코너 R${fmtW(r)} · 유효길이 ${e} · AlTiN 코팅`);
// SUS 황삭 4날(부등분할) · 알루미늄 황삭 3날 · 난삭재 황삭 5날 · 이중 선단각(셀프 센터링) 드릴 3D
for (const [d, l1, l, sh] of [[5, 13, 60, 6], [6, 13, 60, 6], [7, 18, 70, 8], [8, 19, 70, 8], [9, 20, 70, 10], [10, 22, 70, 10], [11, 25, 80, 12], [12, 26, 80, 12]] as Pt[]) push(rec('E', 'TSE-S', 'RM', d, l1, l, sh, 4, 0, 'rougher', false, SRC_MAKER), `황삭(라핑) 4날 · 부등분할 · 코너 R${d <= 8 ? 0.2 : 0.3} · 스테인리스`);
for (const [d, l1, l, sh] of [[6, 15, 60, 6], [8, 20, 65, 8], [10, 25, 70, 10], [12, 30, 80, 12]] as Pt[]) push(rec('E', 'TSE-AL', 'RM', d, l1, l, sh, 3, 0, 'rougher', false, SRC_MAKER), '황삭(라핑) · 알루미늄 고이송');
for (const [d, l1, l, sh] of [[6, 16, 60, 6], [8, 16, 65, 8], [10, 22, 70, 10], [12, 26, 80, 12], [14, 26, 80, 14], [16, 32, 90, 16], [20, 38, 100, 20]] as Pt[]) push(rec('E', 'TSE-NT', 'RH5', d, l1, l, sh, 5, 0, 'rougher', false, SRC_MAKER), `황삭(라핑) 5날 · 부등분할 · 코너 R${d <= 8 ? 0.2 : 0.3} · 티타늄·인코넬`);
for (const [lo, hi, l1, l, sh] of [[3, 3.5, 20, 55, 4], [3.6, 4, 25, 55, 4], [4.1, 5, 32, 62, 5], [5.1, 6, 36, 66, 6], [6.1, 7, 42, 74, 7], [7.1, 8, 46, 79, 8], [8.1, 9, 50, 84, 9], [9.1, 10, 53, 89, 10], [10.1, 11, 55, 95, 11], [11.1, 12, 62, 102, 12], [12.1, 13, 62, 102, 13], [13.1, 14, 64, 107, 14], [14.1, 15, 67, 111, 15], [15.1, 16, 69, 115, 16], [16.1, 17, 71, 119, 17], [17.1, 18, 74, 123, 18], [18.1, 19, 76, 127, 19], [19.1, 20, 80, 131, 20]]) {
  for (const d of range(lo, hi, 0.1)) push(rec('D', 'TSD-G', 'W3', d, l1, l, sh, 2, 3, 'point', false, SRC_MAKER), '이중 선단각 · 셀프 센터링 3D');
}
// ── 제조사 엔드밀 대조 4차 (2026-12-06): 고경도 리브 4종(Si 계열 코팅)·범용 리브 4날 코너R·고경도 스트롱 볼 ──
{
  const eCode = (e: number) => Number.isInteger(e) ? `E${e}` : `E${Math.floor(e)}P${Math.round((e % 1) * 10)}`;
  const seen = new Set<string>();
  const addRib = (base: string, d: number, l1: number, sh: number, e: number, l: number, fl: number, shp: string, note: string) => {
    const baseSh = d < 3 ? 4 : d <= 6 ? 6 : d;
    let sfx = `${base}${eCode(e)}${sh === baseSh ? '' : `S${sh}`}`;
    if (seen.has(`${sfx}|${d}`)) sfx = `${base}${eCode(e)}T${l}${sh === baseSh ? '' : `S${sh}`}`;
    if (seen.has(`${sfx}|${d}`)) return; // 제조사 표의 중복 행
    seen.add(`${sfx}|${d}`);
    push(rec('E', 'TSE-LN', sfx, d, l1, l, sh, fl, 0, shp, false, SRC_MAKER), `${note} · 유효길이 ${fmtW(e)} · 전장 ${l}`);
  };
  const z = (es: number[], ls: number[] | number): [number, number][] => es.map((e, i) => [e, Array.isArray(ls) ? ls[i] : ls]);
  // 고경도 리브 2날 스퀘어 ⌀0.1~0.9
  for (const [d, l1, es] of [[0.1, 0.15, [0.3, 0.5]], [0.2, 0.3, [0.5, 1, 2]], [0.3, 0.45, [0.5, 1, 1.5, 2, 2.5, 3]], [0.4, 0.6, [1, 1.5, 2, 2.5, 3, 3.5, 4]], [0.5, 0.7, [1, 2, 3, 4, 5, 6, 8]], [0.6, 0.9, [2, 3, 4, 5, 6, 8, 10]], [0.7, 1, [2, 4, 6, 8, 10, 12]], [0.8, 1.2, [2, 3, 4, 5, 6, 8, 10, 12]], [0.9, 1.3, [6, 8, 10]]] as [number, number, number[]][])
    for (const e of es) addRib('HSQ2', d, l1, 4, e, 45, 2, 'square', '고경도 리브 2날 · Si 계열 코팅');
  // 고경도 리브 4날 스퀘어 ⌀1~12
  for (const [d, l1, sh, rows] of [[1, 1.5, 4, z([3, 4, 6, 8, 10], 45)], [1.5, 2.3, 4, z([4, 6, 8, 10, 12, 16], [45, 45, 45, 45, 45, 50])], [2, 3, 4, z([6, 8, 10, 12, 16, 20], [45, 45, 45, 45, 50, 50])], [3, 4.5, 6, z([8, 10, 12, 16, 20], [50, 50, 50, 60, 60])], [4, 6, 6, z([10, 12, 16, 20, 25], [50, 50, 60, 60, 65])], [5, 8, 6, z([16, 30], [60, 70])], [6, 9, 6, z([15, 20, 30], [60, 60, 70])], [8, 12, 8, z([20, 30, 40], [65, 80, 100])], [10, 15, 10, z([25, 35, 45], [70, 100, 100])], [12, 18, 12, z([30, 40, 50], [80, 110, 110])]] as [number, number, number, [number, number][]][])
    for (const [e, l] of rows) addRib('HSQ4', d, l1, sh, e, l, 4, 'square', '고경도 리브 4날 · Si 계열 코팅');
  // 고경도 리브 4날 코너R
  const HC: [number, number[], number, number, [number, number][]][] = [
    [0.8, [0.05], 4, 1.2, z([2, 4, 6], 45)], [0.8, [0.1], 4, 1.2, z([2, 4], 45)],
    [1, [0.05], 4, 1.5, z([4, 6, 8, 10], 45)], [1, [0.1, 0.3], 4, 1.5, z([4, 6, 8], 45)], [1, [0.2], 4, 1.5, z([4, 6, 8, 10, 12], 45)],
    [1.5, [0.1], 4, 2.3, z([4, 6, 8, 10], 45)], [1.5, [0.2], 4, 2.3, z([4, 6, 8, 10, 12, 16], [45, 45, 45, 45, 45, 50])],
    [2, [0.1, 0.5], 4, 3, z([4, 6, 8, 10, 12], 45)], [2, [0.2], 4, 3, z([4, 6, 8, 10, 12, 16], [45, 45, 45, 45, 45, 50])], [2, [0.3], 4, 3, z([6, 8, 10, 12], 45)],
    [3, [0.2, 0.3, 0.5, 1], 6, 4.5, z([8, 10, 12, 16, 20], [50, 50, 50, 60, 60])], [3, [0.2, 0.3, 0.5, 1], 3, 4.5, z([10], 50)], [3, [0.1, 0.2, 0.3, 0.5, 1], 4, 4.5, z([10], 50)], [3, [0.1], 6, 4.5, z([12], 50)],
    [4, [0.2, 0.5], 6, 6, z([10, 12, 16, 20, 25, 30], [50, 50, 60, 60, 65, 70])], [4, [0.3], 6, 6, z([10, 12, 16, 20], [50, 50, 60, 60])], [4, [0.1, 0.2, 0.3, 0.5, 1], 4, 6, z([12], 50)], [4, [0.5], 4, 6, z([16, 16], [50, 100])],
    [5, [0.5], 6, 7.5, z([18], 60)], [6, [0.1], 6, 9, z([20], 60)], [6, [0.2, 0.3, 0.5, 1], 6, 9, z([20, 20, 20], [60, 75, 100])],
    [8, [0.1], 8, 12, z([24], 65)], [8, [0.2, 0.3, 0.5, 1], 8, 12, z([24, 24, 24], [65, 75, 100])],
    [10, [0.2, 0.5], 10, 15, z([30, 30], [75, 100])], [10, [1], 10, 15, z([30, 30, 30], [75, 100, 150])], [12, [0.5, 1], 12, 18, z([30, 30, 30], [80, 110, 150])],
  ];
  for (const [d, rs, sh, l1, rows] of HC) for (const r of rs) for (const [e, l] of rows) addRib(`HCR4${rCode(r)}`, d, l1, sh, e, l, 4, 'corner', `고경도 리브 4날 코너 R${fmtW(r)} · Si 계열 코팅`);
  // 고경도 리브 2날 볼 (지름 = 2×R)
  const HB: [number, number, number, [number, number][]][] = [
    [0.05, 0.1, 4, z([0.2, 0.3, 0.5], 45)], [0.1, 0.2, 4, z([0.6, 1, 1.5, 2], 45)], [0.15, 0.3, 4, z([1, 2, 2.5, 3], 45)], [0.2, 0.4, 4, z([1, 1.5, 2, 2.5, 3, 4, 5], 45)], [0.25, 0.5, 4, z([1, 1.5, 2, 2.5, 3, 4, 5, 6, 8], 45)],
    [0.3, 0.6, 4, z([2, 3, 4, 5, 6, 8, 10], 45)], [0.4, 0.8, 4, z([2, 3, 4, 5, 6, 8, 10, 12], 45)], [0.5, 1, 4, z([3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20], [45, 45, 45, 45, 45, 45, 45, 45, 45, 50, 50, 50, 50])],
    [0.6, 1.2, 4, z([4, 6, 8, 10, 12], 45)], [0.75, 1.5, 4, z([4, 6, 8, 10, 12, 14, 16, 18, 20], [45, 45, 45, 45, 45, 50, 50, 50, 50])], [1, 2, 4, z([6, 8, 10, 12, 14, 16, 18, 20, 25, 30], [45, 45, 45, 45, 50, 50, 50, 50, 60, 70])],
    [1.25, 2.5, 4, z([8, 10, 12, 16, 20], [45, 45, 45, 50, 50])], [1.5, 3, 6, z([8, 10, 12, 14, 16, 18, 20, 25, 30, 35], [50, 50, 50, 60, 60, 60, 60, 65, 70, 80])], [2, 4, 6, z([10, 12, 16, 20, 25, 30, 35, 40], [50, 50, 60, 60, 65, 70, 80, 80])],
    [2.5, 5, 6, z([12, 30], [50, 70])], [3, 7, 6, z([15], 60)], [3, 6, 6, z([20, 30], [60, 70])], [4, 8, 8, z([15, 20, 30], [65, 65, 80])], [5, 10, 10, z([20, 25, 35], [60, 70, 100])], [6, 12, 12, z([30, 40], [80, 110])],
  ];
  for (const [r, l1, sh, rows] of HB) for (const [e, l] of rows) addRib('HB2', r2(r * 2), l1, sh, e, l, 2, 'ball', `고경도 리브 2날 볼 R${fmtW(r)} · Si 계열 코팅`);
  // 범용 리브 4날 코너R (AlTiN)
  for (const [d, rs, sh, l1, rows] of [[4, [0.1, 0.2, 0.3, 0.5, 1], 6, 6, z([12, 16, 20, 25], [54, 54, 65, 65])], [6, [0.3, 0.5, 1, 1.5, 2], 6, 9, z([15], 65)], [8, [0.3, 0.5, 1, 1.5, 2], 8, 12, z([20], 65)], [10, [0.3, 0.5, 1, 1.5, 2], 10, 15, z([25], 76)], [12, [0.5, 1, 1.5, 2], 12, 18, z([30], 82)]] as [number, number[], number, number, [number, number][]][])
    for (const r of rs) for (const [e, l] of rows) addRib(`CR4${rCode(r)}`, d, l1, sh, e, l, 4, 'corner', `리브 4날 코너 R${fmtW(r)} · AlTiN 코팅`);
}
// 고경도 2날 스트롱 볼(날 짧고 강성 높음) R0.05~R6
for (const [r, l1, l, sh] of [[0.05, 0.1, 40, 4], [0.1, 0.2, 40, 4], [0.15, 0.3, 40, 4], [0.2, 0.4, 40, 4], [0.25, 0.5, 40, 4], [0.3, 0.6, 40, 4], [0.35, 0.7, 40, 4], [0.4, 0.8, 40, 4], [0.45, 0.9, 40, 4], [0.5, 1.5, 40, 6], [0.75, 2.3, 40, 6], [1, 3, 45, 6], [1.5, 4.5, 45, 6], [2, 6, 45, 6], [2.5, 7.5, 50, 6], [3, 8, 60, 6], [4, 11, 60, 8], [5, 13, 60, 10], [6, 15, 60, 12]] as Pt[])
  push(rec('E', 'TSE-H', 'SB2', r2(r * 2), l1, l, sh, 2, 0, 'ball', false, SRC_MAKER), `스트롱 볼 2날 R${fmtW(r)} · 짧은 날 · Si 계열 코팅`);
// 라핑 짧은 날(제조사 표의 같은 지름 두 번째 길이) · 3/4/5날
for (const [d, l1, l, sh] of [[6, 10, 54, 6], [8, 12, 65, 8], [10, 15, 65, 10], [12, 20, 76, 12], [16, 25, 82, 16], [20, 30, 82, 20]] as Pt[]) { const f = d <= 4 ? 3 : d <= 12 ? 4 : 5; push(rec('E', 'TSE-G', 'RHS', d, l1, l, sh, f, 0, 'rougher', false, SRC_MAKER), `황삭(라핑) ${f}날 · 짧은 날`); }
// ── 세계 대조 10차 (2026-12-06, OSG·Sumitomo): 심공 파일럿 드릴 · 스터브(초단날) 엔드밀 ──
// 심공 파일럿: 긴 드릴이 들어가기 전에 얕은 안내 구멍을 내는 짧은 드릴. 지름은 본 드릴보다 0.03 크게.
for (const d of range(3, 12, 0.5)) push(rec('D', 'TSD-DH', 'PL', r2(d + 0.03), Math.round(d * 2.5), Math.round(d * 2.5 + Math.max(45, d * 5)), Math.ceil(d), 2, 2, 'point', true, SRC_WORLD), `심공 파일럿 드릴 · 본 드릴 ⌀${fmtW(d)}용(+0.03) · 깊이 약 2D`);
// 스터브 엔드밀: 날길이 약 1D — 가장 짧고 휨이 적음
for (const d of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 16, 20]) { const sh = d <= 4 ? 4 : d <= 6 ? 6 : d; push(rec('E', 'TSE-G', 'SQ4ST', d, d, d <= 6 ? 45 : d <= 10 ? 60 : d <= 12 ? 65 : d <= 16 ? 75 : 85, sh, 4, 0, 'square', false, SRC_WORLD), '스터브(초단날) 4날 · 날길이 1D'); }
// ── 세계 대조 11차 (2026-12-06, NS Tool·MISUMI·Harvey·인도·중국 오픈마켓): 최종 보강 ──
// 테이퍼넥 볼: 목이 원뿔처럼 굵어져 같은 깊이에서 일반 롱넥보다 덜 휜다. E 뒤 숫자 = 유효길이
for (const [r, es] of [[0.2, [4, 6, 8]], [0.3, [6, 8, 10]], [0.5, [8, 12, 16, 20]], [0.75, [10, 16, 20]], [1, [12, 16, 20, 30]], [1.5, [16, 20, 30]], [2, [20, 30, 40]], [3, [30, 40, 50]]] as [number, number[]][])
  for (const e of es) { const d = r2(r * 2); const sh = d <= 3 ? 4 : 6; push(rec('E', 'TSE-LN', `TNB2E${e}`, d, r2(d * 1.5), Math.max(50, Math.ceil((e + 35) / 10) * 10), sh, 2, 0, 'ball', false, SRC_WORLD), `테이퍼넥 볼 2날 R${fmtW(r)} · 유효길이 ${e} · 넥 편측 약 1°`); }
// 코어 드릴 3날: 이미 뚫린 주조 구멍·하공을 넓히는 드릴(중심 날 없음)
for (const d of range(6, 20, 0.5)) push(rec('D', 'TSD-G', 'CD3', d, Math.round(d * 3 + 6), Math.round(d * 3 + 6 + Math.max(40, d * 3.2)), Math.ceil(d), 3, 3, 'point', false, SRC_WORLD), '코어 드릴 3날 · 주조 구멍·하공 확대용(맨 소재 천공 불가)');
// 역구배(백드래프트) 커터: 포켓 바닥 모서리를 벽에 닿지 않게 정리. 숫자 = 편측 역구배 각도
for (const ang of [3, 5]) for (const d of [1, 1.5, 2, 3, 4, 6, 8, 10, 12]) { const sh = d <= 3 ? 4 : d <= 6 ? 6 : d; push(rec('E', 'TSE-TP', `BK${ang}`, d, r2(d * 1.5), d <= 6 ? 50 : 75, sh, d < 3 ? 2 : 4, 0, 'taper', false, SRC_WORLD), `역구배(백드래프트) 편측 ${ang}° · 포켓 바닥 모서리 정리`); }
// 키시트: 풀 R 날(둥근 홈) · 엇갈린 날(스태거, 깊은 홈 칩 배출)
for (const [dd, ws] of [[6, [1, 1.5, 2]], [10, [1.5, 2, 3]], [12, [2, 3, 4]], [16, [2, 3, 4, 5]], [20, [3, 4, 5, 6]], [25, [4, 5, 6, 8]]] as [number, number[]][]) for (const w of ws) {
  const c = String(Math.round(w * 10)).padStart(2, '0'); const sh = dd <= 6 ? 4 : dd <= 12 ? 6 : dd <= 20 ? 10 : 16; const l = dd <= 12 ? 57 : 75;
  push(rec('E', 'TSE-KS', `KR${c}`, dd, w, l, sh, dd <= 8 ? 4 : dd <= 16 ? 6 : 8, 0, 'keyseat', false, SRC_WORLD), `풀 R 날 · 날폭 ${w} (R${fmtW(w / 2)}) · 둥근 홈`);
  if (dd >= 12) push(rec('E', 'TSE-KS', `KZ${c}`, dd, w, l, sh, dd <= 16 ? 8 : 10, 0, 'keyseat', false, SRC_WORLD), `엇갈린 날(스태거) · 날폭 ${w} · 깊은 홈`);
}
// 이중 선단각(셀프 센터링) 드릴 5D — 제조사 게시 치수 그대로
for (const [lo, hi, l1, l, sh] of [[3, 4.1, 45, 80, 4], [4.2, 5.1, 45, 80, 5], [5.2, 6.1, 50, 83, 6], [6.2, 7.1, 53, 85, 7], [7.2, 8.1, 58, 90, 8], [8.2, 9.1, 54, 98, 9], [9.2, 10.1, 68, 105, 10], [10.2, 11.1, 73, 110, 11], [11.2, 12.1, 80, 120, 12], [12.2, 13.1, 90, 137, 13], [13.2, 14.1, 96, 147, 14], [14.2, 15.1, 100, 153, 15], [15.2, 16.1, 112, 160, 16], [16.2, 17.1, 112, 160, 17], [17.2, 18.1, 112, 160, 18], [18.2, 19.1, 112, 160, 19], [19.2, 20, 112, 160, 20]])
  for (const d of range(lo, hi, 0.1)) push(rec('D', 'TSD-G', 'W5', d, l1, l, sh, 2, 5, 'point', false, SRC_MAKER), '이중 선단각 · 셀프 센터링 5D');
// ── 세계 대조 12차 (2026-12-06, 정밀 대조: Haimer·MAPAL·Gühring·Emuge-Franken): 코너 챔퍼·고능률 오일홀 리머·렌즈형·교차구멍 디버링 리머 ──
// 코너 챔퍼(C면) 엔드밀: 날 끝 모서리를 45°로 살짝 깎아 이 빠짐을 줄인 4날 스퀘어
for (const d of [3, 4, 5, 6, 8, 10, 12, 16, 20]) { const c = d <= 5 ? 0.1 : d <= 12 ? 0.2 : 0.3; const sh = d <= 6 ? 6 : d; push(rec('E', 'TSE-G', 'CC4', d, r2(d * 1.25), d <= 6 ? 50 : d <= 10 ? 60 : d <= 12 ? 65 : d <= 16 ? 75 : 85, sh, 4, 0, 'square', false, SRC_WORLD), `코너 챔퍼 4날 · C${c}×45° · 모서리 이 빠짐 억제`); }
// 고능률 오일홀 다날 리머: 내부 급유 + 날수 4~8로 이송을 올리는 H7 리머
for (const d of range(3, 20, 0.1)) { const m = reamDims(d); push(rec('R', 'TSR-HX', 'HPC', d, m.l1, m.l, m.sh, d < 6 ? 4 : d <= 12 ? 6 : 8, 0, 'helical', true, SRC_WORLD), `고능률 오일홀 리머 H7 · ${d < 6 ? 4 : d <= 12 ? 6 : 8}날 · 내부 급유`); }
// 교차구멍 디버링 리머: 리밍한 구멍 안에서 가로 구멍과 만나는 자리의 버를 제거(구멍 지름보다 0.03 작게)
for (const d of [3, 4, 5, 6, 8, 10]) { const m = reamDims(d); push(rec('R', 'TSR-HX', 'DBR', r2(d - 0.03), m.l1, m.l, m.sh, 6, 0, 'helical', true, SRC_WORLD), `교차구멍 디버링 리머 · 구멍 ⌀${d}용(-0.03) · 내부 급유`); }
// 렌즈형 서클세그먼트: 큰 R의 볼록한 바닥 날 — 5축 바닥면 정삭을 넓은 간격으로
for (const [d, R, l] of [[4, 6, 62], [6, 10, 62], [8, 0, 75], [10, 0, 83], [12, 25, 93]]) push(rec('E', 'TSE-BR', 'LN3', d, d, l, d <= 6 ? 6 : d, 3, 0, 'oval', false, SRC_WORLD), R ? `렌즈형 3날 · 바닥 R${R} · 5축 바닥 정삭` : '렌즈형 3날 · 5축 바닥 정삭 · 바닥 R은 견적 시 안내');
// ── 세계 대조 13차 (2026-12-06, 2차 대조: Walter·Micro 100·Iscar): 면취 겸용 나사 밀·프로파일링 바·키웨이 브로칭 바·코너R T홈 ──
// 면취 겸용 나사 밀: 나사를 깎은 뒤 같은 공구로 입구 90° 면취까지
for (const t of METRIC.filter(t => t.major >= 3 && t.major <= 16)) { const cd = r2(t.major * 0.75); push(rec('E', 'TSE-TM', `${t.code}CS`, cd, Math.round(t.major * 2 + 4), cd <= 6 ? 57 : 72, Math.max(6, Math.ceil(t.major)), 3, 0, 'thread', cd >= 6, SRC_WORLD), `${t.label}${t.pitch} · 입구 90° 면취 겸용 · 가공 깊이 2×D`); }
// 소경 프로파일링 바: 선반에서 구멍 안쪽을 모양대로 깎는 바(날끝 R0.1~0.2)
for (const d of [3, 4, 5, 6, 8]) push(rec('R', 'TSR-BB', 'PF', d, r2(d * 3), 50, d <= 4 ? 4 : d <= 6 ? 6 : 8, 1, 3, 'borer', d >= 3, SRC_WORLD), `내경 프로파일링 · 최소 내경 ⌀${d} · 날끝 R${d <= 4 ? 0.1 : 0.2}`);
// 키웨이 브로칭 바: 선반 주축을 고정하고 밀어서 구멍 안에 키 홈을 파는 바. 뒤 숫자 = 키 폭
for (const [w, b] of [[2, 6], [3, 8], [4, 10], [5, 12], [6, 16]]) push(rec('R', 'TSR-GV', `KW${String(w * 10).padStart(2, '0')}`, b, r2(w * 5), b <= 8 ? 60 : 75, b <= 8 ? 8 : 10, 1, 0, 'borer', false, SRC_WORLD), `키웨이 브로칭 · 키 폭 ${w} · 최소 내경 ⌀${b}`);
// 코너R T홈 커터: 홈 모서리에 R을 남겨 응력 집중을 줄임
for (const [dd, w] of [[12.5, 6], [16, 8], [18, 8], [21, 9], [25, 11], [32, 14]]) push(rec('E', 'TSE-TS', 'TSR', dd, w, dd <= 21 ? 70 : dd <= 32 ? 90 : 110, dd <= 16 ? 10 : dd <= 25 ? 16 : 25, dd < 20 ? 6 : 8, 0, 'tslot', false, SRC_WORLD), `코너R T홈 · 날폭 ${w} · 모서리 R${dd <= 18 ? 0.5 : 1}`);
// 같은 지름의 다른 길이·자루 — 품번 타입 뒤에 V(날 길이)T(전장)[S(자루)]를 붙인다. 예 TSE-S-SQ4V25T70-08.0
const MAKER_VARIANTS: [string, string, string, number, [number, number, number, number][]][] = [ // 시리즈, 기본 타입, 형상, 날수, [지름, L1, L, 자루]
  ['TSE-S', 'SQ4', 'square', 4, [[3, 10, 60, 6], [4, 12, 60, 6], [6, 15, 60, 6], [6, 20, 65, 6], [7, 20, 70, 8], [8, 20, 70, 8], [8, 25, 70, 8], [8, 30, 80, 8], [9, 25, 80, 10], [10, 25, 80, 10], [10, 35, 80, 10], [12, 30, 80, 12], [12, 40, 90, 12]]],
  ['TSE-H', 'SQ4', 'square', 4, [[6, 15, 75, 6], [8, 20, 75, 8], [10, 25, 75, 10]]],
  ['TSE-H', 'B4', 'ball', 4, [[4, 8, 60, 4]]],
  ['TSE-H', 'B2', 'ball', 2, [[1, 2, 50, 6], [1.5, 4, 50, 6], [2, 5, 60, 6], [3, 8, 60, 3], [3, 8, 80, 6], [4, 8, 80, 4], [4, 8, 70, 6], [6, 12, 90, 6], [8, 14, 100, 8], [10, 18, 100, 10], [12, 22, 110, 12]]],
  ['TSE-G', 'SQ2', 'square', 2, [[1.5, 3, 54, 6], [1.5, 6, 54, 6], [1.5, 8, 54, 6], [2, 4, 54, 6], [2, 8, 54, 6], [2, 10, 54, 6], [3, 6, 65, 6], [3, 10, 65, 6], [3, 12, 65, 6], [4, 8, 65, 6], [4, 12, 65, 6], [4, 16, 65, 6]]],
  ['TSE-S', 'CR4R030', 'corner', 4, [[6, 13, 60, 6], [10, 22, 70, 10], [12, 26, 80, 12]]],
  ['TSE-S', 'RM', 'rougher', 4, [[6, 10, 60, 6], [8, 12, 70, 8], [10, 15, 70, 10], [12, 20, 80, 12]]],
  ['TSE-AL', 'RM', 'rougher', 3, [[6, 25, 80, 6], [8, 30, 90, 8], [10, 40, 100, 10], [12, 50, 110, 12]]],
  ['TSE-DC', 'B2', 'ball', 2, [[4, 20, 90, 6]]],
];
for (const [std, base, shp, fl, rows] of MAKER_VARIANTS) for (const [d, l1, l, sh] of rows) {
  const stdSh = sh === (d <= 6 ? 6 : Math.ceil(d / 2) * 2) || std !== 'TSE-H';
  push(rec('E', std, `${base}V${Math.round(l1)}T${l}${stdSh ? '' : `S${sh}`}`, d, l1, l, sh, fl, 0, shp, false, SRC_MAKER), `날 길이 ${l1} · 전장 ${l} · 생크 ${sh} (길이 선택형)`);
}
MAKER_POINTS['TSE-G|B2'] = [[1, 2.5, 54, 6], [1.5, 4, 54, 6], [2, 5, 54, 6], [2.5, 7, 65, 6], [3, 8, 65, 6], [3.5, 8, 76, 6], [4, 8, 76, 6], [4.5, 10, 82, 6], [5, 10, 82, 6], [5.5, 11, 90, 6], [6, 12, 90, 6], [6.5, 14, 102, 8], [7, 14, 102, 8], [7.5, 14, 102, 8], [8, 14, 102, 8], [8.5, 18, 102, 10], [9, 18, 102, 10], [9.5, 18, 102, 10], [10, 18, 102, 10], [10.5, 22, 102, 12], [11, 22, 102, 12], [11.5, 22, 102, 12], [12, 22, 107, 12]];
// 제조사 표에만 있고 우리 표에 없던 형식·사이즈 추가: 더블마진 5D(오일홀 없음) · 센터 드릴 1.5·3·6
for (const [d, l1, l, sh] of PM5) push(rec('D', 'TSD-PR', '5D', d, l1, l, sh, 2, 5, 'point', false, SRC_MAKER), '더블마진 · 오일홀 없음');
for (const [d, l1, l, sh] of [[1.5, 1.5, 45, 5], [3, 3, 54, 6], [6, 7, 76, 12]] as Pt[]) push(rec('D', 'TSD-CT', '60', d, l1, l, sh, 2, 0, 'center60', false, SRC_MAKER), `파일럿 ⌀${d} × 몸통 ⌀${sh}`);
let makerApplied = 0;
for (let i = 0; i < list.length; i++) {
  const r = list[i], k = `${r.std}|${r.no.split('-')[2]}`;
  const rg = MAKER_RANGES[k]?.find(x => r.id_mm >= x[0] - 1e-9 && r.id_mm <= x[1] + 1e-9);
  const sfx = r.no.split('-')[2], pk = Object.keys(MAKER_PREFIX).find(p => p.startsWith(r.std + '|') && sfx.startsWith(p.split('|')[1]) && /^CR\dR\d{3}$/.test(sfx));
  const pt = (MAKER_POINTS[k] ?? (pk ? MAKER_PREFIX[pk] : undefined))?.find(x => Math.abs(x[0] - r.id_mm) < 1e-9);
  const hit = rg ? { l1: rg[2], l: rg[3], sh: rg[4] } : pt ? { l1: pt[1], l: pt[2], sh: pt[3] } : null;
  if (!hit) { if (r.source === SRC_MAKER && !r.verified) { list[i] = { ...r, verified: true }; makerApplied++; } continue; }
  const fl = r.family === 'R' ? (r.id_mm <= 2.5 ? 3 : r.id_mm <= 6 ? 4 : 6) : r.flutes;
  list[i] = { ...r, w_mm: hit.l1, l_mm: hit.l, d_mm: hit.sh ?? r.d_mm, flutes: fl, source: SRC_MAKER, verified: true }; makerApplied++;
}
export const MAKER_VERIFIED_COUNT = makerApplied;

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
