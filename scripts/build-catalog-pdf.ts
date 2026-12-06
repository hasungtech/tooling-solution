// 종합 카탈로그 PDF 자동 생성 — `npm run build` 때마다 사이트 품번 데이터에서 새로 만든다.
// 품번이 늘면 다음 배포에 쪽수·품번 수·표지 날짜가 자동으로 바뀐다 (2026-12-05 대표 결재).
// 결재 항목: 전 품번 수록 · 경쟁사 이름 없음 · 가격 없음 · 절삭조건 시작값 수록 · 연락처는 메일·웹(전화번호 없음 — 2026-12-06 대표 결정).
// 출력: public/catalog/Tooling-Solution-Catalog.pdf, public/catalog/pdf/<시리즈>.pdf

import fs from 'node:fs';
import path from 'node:path';
import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, rgb, type PDFFont, type PDFImage, type PDFPage } from 'pdf-lib';
import { CATALOG } from '../lib/catalog/data';
import { DIM_OVERRIDE, SERIES, SERIES_EN } from '../lib/catalog/series';
import { CUT_TABLE } from '../lib/calc';
import { FACTS } from '../lib/facts';
import { GUIDE } from '../lib/guide';
import { LOGO_H, LOGO_PNG_B64, LOGO_W } from '../lib/brandLogo';
import type { SpecRecord } from '../lib/catalog/types';

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'public/catalog');
const W = 595.28, H = 841.89, M = 40;
const INK = rgb(0.055, 0.055, 0.063), MUTE = rgb(0.42, 0.42, 0.44), LINE = rgb(0.9, 0.9, 0.91);
const GOLD = rgb(0.788, 0.541, 0.043), GOLD_D = rgb(0.54, 0.353, 0), HL = rgb(0.91, 0.765, 0.416), SOFT = rgb(0.984, 0.953, 0.886), BG = rgb(0.969, 0.969, 0.973);
const MAT: Record<string, [number, number, number]> = { P: [0.184, 0.435, 0.839], M: [0.949, 0.761, 0], K: [0.851, 0.227, 0.184], N: [0.18, 0.616, 0.357], S: [0.878, 0.478, 0.071], H: [0.478, 0.478, 0.502] };
const MAT_KO: Record<string, string> = { P: '일반강', M: '스테인리스', K: '주철', N: '비철금속', S: '내열합금·티타늄', H: '고경도강' };
const MAT_EN: Record<string, string> = { P: 'Steel', M: 'Stainless', K: 'Cast iron', N: 'Non-ferrous', S: 'Superalloy / Ti', H: 'Hardened steel' };
const MAT_EX: Record<string, string> = { P: 'S45C · SCM440 · SS400', M: 'SUS304 · SUS316', K: 'FC250 · FCD450', N: 'A6061 · A7075 · C3604', S: 'Inconel 718 · Ti-6Al-4V', H: 'SKD11 · HRC45–70' };
const FAM: Record<string, [string, string]> = { D: ['드릴', 'DRILLS'], E: ['엔드밀', 'END MILLS'], R: ['리머·보링', 'REAMERS'], T: ['탭', 'TAPS'] };
const SHAPE: Record<string, string> = { point: '드릴', square: '스퀘어', ball: '볼', corner: '코너R', straight: '스트레이트', helical: '헬리컬', borer: '보링바', keyseat: '키시트', 'tap-point': '포인트 탭', burr: '로터리 버', saw: '슬리팅쏘', doubleangle: '더블앵글', broach: '브로치', portmill: '포트 밀', step: '스텝' };

type Fonts = { r: PDFFont; b: PDFFont; cs: Set<number> };
const fmtD = (d: number) => (Math.abs(d * 10 - Math.round(d * 10)) > 1e-6 ? d.toFixed(2) : d.toFixed(1));
const variantOf = (r: SpecRecord) => r.no.slice(r.std.length + 1).replace(/-[^-]+$/, '');
const edition = (() => { const d = new Date(Date.now() + 9 * 3600_000); return `${d.getUTCFullYear()}.${String(d.getUTCMonth() + 1).padStart(2, '0')}`; })();

async function newDoc(title: string): Promise<{ doc: PDFDocument; f: Fonts; logo: PDFImage }> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  doc.setTitle(title); doc.setAuthor('Tooling Solution'); doc.setSubject('Carbide cutting tools catalog'); doc.setCreator('toolingsolution.ai');
  // Noto Sans KR(OFL)을 KS X 1001 한글 2,350자 + 라틴·기호로 줄인 글꼴. pdf-lib의 글꼴 쪼개기(subset)는 이 글꼴에서 글자가 빠지므로 통째로 넣는다(약 440KB).
  const r = await doc.embedFont(fs.readFileSync(path.join(ROOT, 'scripts/fonts/TS-KR-Regular.ttf')), { subset: false });
  const b = await doc.embedFont(fs.readFileSync(path.join(ROOT, 'scripts/fonts/TS-KR-Bold.ttf')), { subset: false });
  const logo = await doc.embedPng(Buffer.from(LOGO_PNG_B64, 'base64'));
  return { doc, f: { r, b, cs: new Set(r.getCharacterSet()) }, logo };
}

// 글꼴에 없는 글자는 비슷한 글자로 바꾼다 (PDF가 깨지지 않게)
const MISSING = new Set<string>();
const clean = (f: Fonts, s: string) => [...s.replace(/⌀/g, 'Ø').replace(/″/g, '"')].map(c => { if (f.cs.has(c.codePointAt(0)!)) return c; MISSING.add(c); return '?'; }).join('');
function txt(p: PDFPage, f: Fonts, s: string, x: number, y: number, size = 9, bold = false, color = INK) {
  p.drawText(clean(f, s), { x, y, size, font: bold ? f.b : f.r, color });
}
const tw = (f: Fonts, s: string, size: number, bold = false) => (bold ? f.b : f.r).widthOfTextAtSize(clean(f, s), size);
function txtR(p: PDFPage, f: Fonts, s: string, xr: number, y: number, size = 9, bold = false, color = INK) { txt(p, f, s, xr - tw(f, s, size, bold), y, size, bold, color); }
function wrap(f: Fonts, s: string, width: number, size: number, bold = false): string[] {
  const out: string[] = []; let line = '';
  for (const ch of s.split(/(\s+)/)) {
    const t = line + ch;
    if (tw(f, t, size, bold) > width && line.trim()) { out.push(line.trim()); line = ch.trimStart(); } else line = t;
  }
  if (line.trim()) out.push(line.trim());
  return out;
}
const rect = (p: PDFPage, x: number, y: number, w: number, h: number, color = BG) => p.drawRectangle({ x, y, width: w, height: h, color });
const hline = (p: PDFPage, x1: number, x2: number, y: number, t = 0.6, color = LINE) => p.drawLine({ start: { x: x1, y }, end: { x: x2, y }, thickness: t, color });

/** 쪽 공통 — 머리줄 · 바닥글 · 오른쪽 계열 색인(thumb index) */
function chrome(p: PDFPage, f: Fonts, pageNo: number, head: string, fam?: string) {
  hline(p, M, W - M, H - 34, 1.4, INK);
  txt(p, f, 'TOOLING SOLUTION', M, H - 28, 8, true);
  txtR(p, f, head, W - M, H - 28, 8, false, MUTE);
  hline(p, M, W - M, 34, 0.6, LINE);
  const contact = ['www.toolingsolution.ai', FACTS.email].filter(Boolean).join('  ·  ');
  txt(p, f, contact, M, 22, 7.5, false, MUTE);
  txtR(p, f, String(pageNo), W - M, 22, 8, true);
  if (fam) {
    const order = ['D', 'E', 'R', 'T'];
    order.forEach((k, i) => {
      const y = H - 120 - i * 58;
      const on = k === fam;
      rect(p, W - 14, y, 14, 52, on ? GOLD : BG);
      txt(p, f, k, W - 10.5, y + 21, 9, true, on ? rgb(1, 1, 1) : MUTE);
    });
  }
}

function matDots(p: PDFPage, f: Fonts, groups: string[], x: number, y: number, r = 9) {
  Object.keys(MAT).forEach((m, i) => {
    const on = groups.includes(m);
    const cx = x + i * (r * 2 + 5) + r;
    p.drawCircle({ x: cx, y, size: r, color: on ? rgb(...MAT[m]) : rgb(1, 1, 1), borderColor: on ? undefined : LINE, borderWidth: on ? 0 : 1 });
    const c = on ? (m === 'M' ? INK : rgb(1, 1, 1)) : rgb(0.77, 0.77, 0.78);
    txt(p, f, m, cx - tw(f, m, r, true) / 2, y - r * 0.36, r, true, c);
  });
}

// ── 표지 공통 ─────────────────────────────────────────
// 방침(2026-12-06 대표 지시): 검은 바탕 금지 · 꾸밈 위주의 "AI 티" 금지 → 흰 바탕, 도면식 선화, 표 중심의 정통 공구 카탈로그 표지
const RULE = rgb(0.78, 0.78, 0.8), DRAW = rgb(0.2, 0.2, 0.22);
const seg = (p: PDFPage, x1: number, y1: number, x2: number, y2: number, t = 0.9, color = DRAW, dash?: number[]) => p.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, thickness: t, color, ...(dash ? { dashArray: dash } : {}) });
// 치수선(양끝 화살표) — 가로 또는 세로
function dimLine(p: PDFPage, x1: number, y1: number, x2: number, y2: number) {
  seg(p, x1, y1, x2, y2, 0.5, GOLD_D);
  const a = 4.5, b = 1.6;
  if (y1 === y2) { for (const [x, d] of [[x1, 1], [x2, -1]] as const) { seg(p, x, y1, x + d * a, y1 + b, 0.5, GOLD_D); seg(p, x, y1, x + d * a, y1 - b, 0.5, GOLD_D); } }
  else { for (const [y, d] of [[y1, 1], [y2, -1]] as const) { seg(p, x1, y, x1 + b, y + d * a, 0.5, GOLD_D); seg(p, x1, y, x1 - b, y + d * a, 0.5, GOLD_D); } }
}
// 표지 도면: 2날 드릴 외형도(자루 · 날 · 선단) + 치수 기호
function coverDrawing(p: PDFPage, f: Fonts, x0: number, yc: number, len: number, dia: number) {
  const r = dia / 2, xs = x0 + len * 0.4, xt = x0 + len - dia * 0.32, top = yc + r, bot = yc - r, ch = 4;
  // 자루(모따기 포함)
  seg(p, x0 + ch, top, xs, top, 1.1); seg(p, x0 + ch, bot, xs, bot, 1.1);
  seg(p, x0, top - ch, x0 + ch, top, 1.1); seg(p, x0, bot + ch, x0 + ch, bot, 1.1); seg(p, x0, bot + ch, x0, top - ch, 1.1);
  seg(p, x0 + ch, bot, x0 + ch, top, 0.4, RULE);
  seg(p, xs, bot, xs, top, 0.6);
  // 날부 외형 · 선단(140° 근사)
  seg(p, xs, top, xt, top, 1.1); seg(p, xs, bot, xt, bot, 1.1);
  seg(p, xt, top, x0 + len, yc, 1.1); seg(p, xt, bot, x0 + len, yc, 1.1);
  // 나선 홈: 굵은 선(홈 가장자리) + 가는 선(마진)
  const pitch = dia * 0.78;
  for (let x = xs + 6; x < xt - 4; x += pitch) {
    const x2 = Math.min(x + pitch * 0.62, xt);
    seg(p, x, bot, x2, top, 0.9);
    const x3 = x + pitch * 0.2, x4 = Math.min(x3 + pitch * 0.62, xt);
    if (x4 > x3 && x3 < xt - 4) seg(p, x3, bot, x4, top, 0.35, MUTE);
  }
  // 중심선
  seg(p, x0 - 16, yc, x0 + len + 16, yc, 0.4, GOLD_D, [10, 3, 2, 3]);
  // 치수: 전장 L(위) · 날 길이 L1(아래) · 지름 D(오른쪽) · 자루 d(왼쪽)
  const yL = top + 34, yL1 = bot - 30;
  seg(p, x0, top + 4, x0, yL + 5, 0.35, MUTE); seg(p, x0 + len, yc + 4, x0 + len, yL + 5, 0.35, MUTE);
  dimLine(p, x0, yL, x0 + len, yL);
  txt(p, f, '전장 L', x0 + len / 2 - tw(f, '전장 L', 8, true) / 2, yL + 5, 8, true);
  seg(p, xs, bot - 4, xs, yL1 - 5, 0.35, MUTE); seg(p, x0 + len, yc - 4, x0 + len, yL1 - 5, 0.35, MUTE);
  dimLine(p, xs, yL1, x0 + len, yL1);
  txt(p, f, '날 길이 L1', (xs + x0 + len) / 2 - tw(f, '날 길이 L1', 8, true) / 2, yL1 - 12, 8, true);
  const xD = x0 + len + 30, xd = x0 - 30;
  seg(p, xt + 2, top, xD + 5, top, 0.35, MUTE); seg(p, xt + 2, bot, xD + 5, bot, 0.35, MUTE);
  dimLine(p, xD, bot, xD, top); txt(p, f, '지름 D', xD + 6, yc - 3, 8, true);
  seg(p, x0 - 2, top, xd - 5, top, 0.35, MUTE); seg(p, x0 - 2, bot, xd - 5, bot, 0.35, MUTE);
  dimLine(p, xd, bot, xd, top); txtR(p, f, '자루 d', xd - 6, yc - 3, 8, true);
}

// ── 시리즈 쪽 ─────────────────────────────────────────────
interface Img { std: string; img?: PDFImage }
const COLS2 = [ // 2단 표 (한 단 폭 ≈ 240) — 머리말 2줄: 이름 / 기호
  { k: 'no', h: '품번', h2: 'Part No.', w: 92 }, { k: 'd', h: '지름', h2: 'D', w: 30, r: true }, { k: 'w', h: 'L1', h2: 'L1', w: 28, r: true }, { k: 'l', h: '전장', h2: 'L', w: 28, r: true }, { k: 'sh', h: '생크', h2: 'd', w: 24, r: true }, { k: 'z', h: '날수', h2: 'Z', w: 18, r: true }, { k: 'c', h: '오일홀', h2: '', w: 22, r: true },
] as const;
const COLS1 = [
  { k: 'no', h: '품번', h2: 'Part No.', w: 120 }, { k: 'd', h: '지름', h2: 'D', w: 38, r: true }, { k: 'w', h: 'L1', h2: 'L1', w: 40, r: true }, { k: 'l', h: '전장', h2: 'L', w: 34, r: true }, { k: 'sh', h: '생크', h2: 'd', w: 30, r: true }, { k: 'z', h: '날 수', h2: 'Z', w: 24, r: true }, { k: 'c', h: '오일홀', h2: '', w: 26, r: true }, { k: 'note', h: '비고', h2: 'Note', w: 183 },
] as const;
type Kind = 'drill' | 'mill' | 'reamer' | 'tap' | 'bar';
/** 시리즈별 치수 이름 — L1·D가 공구마다 뜻이 다르므로 글자로 풀어 쓴다 */
function dimNames(std: string, rows: SpecRecord[]): { kind: Kind; D: string; L1: string; L1s: string } {
  const fam = std[2];
  const ov = DIM_OVERRIDE[std];
  if (ov) return { kind: fam === 'R' ? 'reamer' : 'mill', D: `${ov.d.ko} D`, L1: `${ov.l1.ko} L1`, L1s: ov.l1.ko };
  if (rows.some(r => r.shape === 'borer')) return { kind: 'bar', D: std === 'TSR-TH' ? '최소 내경 D' : '최소 내경 D', L1: '가공 깊이 L1', L1s: '깊이' };
  if (fam === 'T') return { kind: 'tap', D: '호칭경 D', L1: '나사부 길이 L1', L1s: '나사부' };
  if (fam === 'R') return { kind: 'reamer', D: std === 'TSR-TP' ? '소단경 D' : '지름 D (H7)', L1: '날 길이 L1', L1s: '날 길이' };
  if (fam === 'E') return { kind: 'mill', D: '지름 D', L1: '날 길이 L1', L1s: '날 길이' };
  return { kind: 'drill', D: std === 'TSD-ST' ? '하공 지름 D' : '지름 D', L1: '홈 길이 L1', L1s: '홈 길이' };
}
/** 치수 기준 그림 — 공구군별 선화 + 전장 L · L1 · 생크 d · 지름 D 치수선 */
function dimFigure(p: PDFPage, f: Fonts, x: number, yTop: number, w: number, kind: Kind, nm: { D: string; L1: string }, coolant: boolean) {
  const h = 92;
  p.drawRectangle({ x, y: yTop - h, width: w, height: h, borderColor: LINE, borderWidth: 0.8 });
  txt(p, f, '치수 기준  DIMENSIONS', x + 8, yTop - 12, 7, true, GOLD_D);
  const ox = x + 120, oy = yTop - 8; // 그림 원점 (y는 아래로)
  const sv = (d: string, o: { fill?: boolean; gold?: boolean; wdt?: number } = {}) =>
    p.drawSvgPath(d, { x: ox, y: oy, borderColor: o.gold ? GOLD : INK, borderWidth: o.wdt ?? 1.1, color: o.fill ? rgb(0.957, 0.957, 0.961) : undefined });
  const L = 0, S = 150, E = 320; // 생크 시작 · 날 시작 · 끝
  const cy = 46, r = 13;
  if (kind === 'bar') {
    sv(`M${L} ${cy - r} L${S - 30} ${cy - r} L${S - 30} ${cy + r} L${L} ${cy + r} Z`, { fill: true });
    sv(`M${S - 30} ${cy - 5} L${E - 14} ${cy - 5} L${E - 14} ${cy + 5} L${S - 30} ${cy + 5} Z`);
    sv(`M${E - 14} ${cy - 5} L${E} ${cy - 11} L${E} ${cy + 1} L${E - 14} ${cy + 5} Z`);
  } else {
    sv(`M${L} ${cy - r} L${S} ${cy - r} L${S} ${cy + r} L${L} ${cy + r} Z`, { fill: true });
    if (kind === 'drill') {
      sv(`M${S} ${cy - r} L${E - 16} ${cy - r + 1} L${E} ${cy} L${E - 16} ${cy + r - 1} L${S} ${cy + r} Z`);
      for (let i = 0; i < 5; i++) sv(`M${S + 14 + i * 30} ${cy - r + 1} Q${S + 28 + i * 30} ${cy} ${S + 42 + i * 30} ${cy + r - 1}`, { wdt: 0.7 });
    } else if (kind === 'mill') {
      sv(`M${S} ${cy - r} L${E - 2} ${cy - r} L${E} ${cy} L${E - 2} ${cy + r} L${S} ${cy + r} Z`);
      for (let i = 0; i < 5; i++) sv(`M${S + 14 + i * 32} ${cy - r} L${S + 36 + i * 32} ${cy + r}`, { wdt: 0.7 });
    } else if (kind === 'reamer') {
      sv(`M${S} ${cy - r + 1} L${E - 4} ${cy - r + 1} L${E} ${cy - r + 5} L${E} ${cy + r - 5} L${E - 4} ${cy + r - 1} L${S} ${cy + r - 1} Z`);
      for (const k of [-6, 0, 6]) sv(`M${S + 8} ${cy + k} L${E - 8} ${cy + k}`, { wdt: 0.6 });
    } else {
      sv(`M${S} ${cy - r + 2} L${E - 14} ${cy - r + 2} L${E} ${cy - 6} L${E} ${cy + 6} L${E - 14} ${cy + r - 2} L${S} ${cy + r - 2} Z`);
      for (let xx = S + 18; xx < E - 6; xx += 9) sv(`M${xx} ${cy - r + 3} L${xx + 4} ${cy + r - 3}`, { wdt: 0.6 });
    }
  }
  if (coolant) p.drawCircle({ x: ox + E - 26, y: oy - cy, size: 2.6, color: GOLD });
  const arrow = (x1: number, y1: number, x2: number, y2: number, gold = false) => {
    sv(`M${x1} ${y1} L${x2} ${y2}`, { gold, wdt: 0.8 });
    const a = Math.atan2(y2 - y1, x2 - x1), s2 = 4.5;
    for (const [px, py, aa] of [[x2, y2, a], [x1, y1, a + Math.PI]] as [number, number, number][])
      p.drawSvgPath(`M${px} ${py} L${px - s2 * Math.cos(aa - 0.4)} ${py - s2 * Math.sin(aa - 0.4)} L${px - s2 * Math.cos(aa + 0.4)} ${py - s2 * Math.sin(aa + 0.4)} Z`, { x: ox, y: oy, color: gold ? GOLD : INK });
  };
  const lab = (s: string, lx: number, ly: number, gold = false, center = true) => { const tw0 = tw(f, s, 7.5, true); txt(p, f, s, ox + lx - (center ? tw0 / 2 : 0), oy - ly - 2.6, 7.5, true, gold ? GOLD_D : INK); };
  const l1s = kind === 'bar' ? S - 30 : S;
  arrow(L, 12, E, 12); rect(p, ox + (L + E) / 2 - 22, oy - 16, 44, 9, rgb(1, 1, 1)); lab('전장 L', (L + E) / 2, 12);
  arrow(l1s, 80, E, 80, true); rect(p, ox + (l1s + E) / 2 - 34, oy - 84, 68, 9, rgb(1, 1, 1)); lab(nm.L1, (l1s + E) / 2, 80, true);
  arrow(-14, cy - r + 1, -14, cy + r - 1); lab('생크 d', -60, cy, false, false);
  const dh = kind === 'bar' ? 6 : r - 1;
  arrow(E + 14, cy - dh, E + 14, cy + dh); lab(nm.D, E + 20, cy, false, false);
  if (coolant) lab('● 오일홀', E - 40, 26, true, false);
}
const cell = (r: SpecRecord, k: string) => k === 'no' ? r.no : k === 'd' ? fmtD(r.id_mm) : k === 'w' ? String(r.w_mm) : k === 'l' ? String(r.l_mm) : k === 'sh' ? String(r.d_mm) : k === 'z' ? String(r.flutes || '') : k === 'c' ? (r.coolant ? '●' : '') : (r.note ?? '');

function groupLabel(rows: SpecRecord[], v: string) {
  const r = rows[0];
  const bits = [SHAPE[r.shape], r.flutes ? `${r.flutes}날` : '', r.xd ? `${r.xd}×D` : '', r.coolant ? '오일홀' : '', /I$|^IN$/.test(v) ? '인치' : ''].filter(Boolean);
  return `${v}${bits.length ? '  ·  ' + bits.join(' · ') : ''}   (${rows.length})`;
}

function drawSeries(doc: PDFDocument, f: Fonts, std: string, img: PDFImage | undefined, startNo: () => number): number {
  const meta = SERIES[std];
  const rows = CATALOG.filter(r => r.std === std);
  const fam = std[2];
  const groups = meta.groups.split('·').map(s => s.trim());
  // 비고가 있는 묶음은 1단(비고 칸 포함), 없는 큰 묶음은 2단 — 묶음 단위로 바꿔 빈 칸을 줄인다
  let one = rows.filter(r => r.note).length / rows.length > 0.6;
  let cols: readonly { k: string; h: string; h2?: string; w: number; r?: boolean }[] = one ? COLS1 : COLS2;
  let colW = cols.reduce((a, c) => a + c.w, 0);
  let lanes = one ? 1 : 2;
  let laneGap = one ? 0 : W - 2 * M - 14 - 2 * colW;
  const setMode = (o: boolean) => { one = o; cols = o ? COLS1 : COLS2; colW = cols.reduce((a, c) => a + c.w, 0); lanes = o ? 1 : 2; laneGap = o ? 0 : W - 2 * M - 14 - 2 * colW; };
  const RH = 10.6, FS = 7.2;
  let pages = 0;
  let page!: PDFPage, y = 0, lane = 0, top = 0;
  const head = `${std}  ${meta.name}`;
  const nm = dimNames(std, rows);
  const newPage = (first: boolean) => {
    page = doc.addPage([W, H]); pages++;
    chrome(page, f, startNo() + pages - 1, `${FAM[fam][0]} · ${head}${first ? '' : '  (계속)'}`, fam);
    if (first) {
      // 시리즈 머리 블록
      const code = std;
      const cw = tw(f, code, 30, true);
      rect(page, M - 2, H - 92, cw + 4, 12, HL);
      txt(page, f, code, M, H - 88, 30, true);
      txt(page, f, meta.name, M, H - 112, 15, true);
      txt(page, f, (SERIES_EN[std] ?? '').split(',')[0], M, H - 127, 8.5, false, MUTE);
      let yy = H - 146;
      const useLines = wrap(f, meta.use, 270, 8.6);
      if (useLines.length > 4) { useLines.length = 4; useLines[3] = useLines[3].replace(/.{2}$/, '…'); }
      yy = H - 143;
      for (const l of useLines) { txt(page, f, l, M, yy, 8.6); yy -= 11.6; }
      if (img) {
        const s = Math.min(230 / img.width, 96 / img.height);
        page.drawImage(img, { x: W - M - 14 - img.width * s, y: H - 150, width: img.width * s, height: img.height * s });
      }
      const dmin = Math.min(...rows.map(r => r.id_mm)), dmax = Math.max(...rows.map(r => r.id_mm));
      const facts: [string, string][] = [['지름 범위', `Ø${fmtD(dmin)} – ${fmtD(dmax)} mm`], ['타입', String(new Set(rows.map(variantOf)).size)], ['품번 수', rows.length.toLocaleString()]];
      yy = H - 204;
      facts.forEach(([k, v], i) => { txt(page, f, k, M + i * 120, yy + 12, 7.5, false, MUTE); txt(page, f, v, M + i * 120, yy, 10.5, true); });
      txt(page, f, '적용 소재 ISO 513', W - M - 14 - 160, yy + 12, 7.5, false, MUTE);
      matDots(page, f, groups, W - M - 14 - 160, yy + 3, 8.5);
      dimFigure(page, f, M, yy - 18, W - 2 * M - 14, nm.kind, nm, rows.some(r => r.coolant));
      hline(page, M, W - M - 14, yy - 120, 1.2, INK);
      top = yy - 134;
    } else top = H - 58;
    y = top; lane = 0;
    drawHead();
  };
  const x0 = () => M + lane * (colW + laneGap);
  const drawHead = () => {
    let x = x0();
    for (const c of cols) {
      const h1 = c.k === 'w' ? nm.L1s : c.k === 'sh' && DIM_OVERRIDE[std]?.sh ? DIM_OVERRIDE[std].sh!.ko : c.h;
      const right = !!c.r;
      right ? txtR(page, f, h1, x + c.w - 3, y + 7, 6.8, true) : txt(page, f, h1, x + 2, y + 7, 6.8, true);
      if (c.h2) right ? txtR(page, f, c.h2, x + c.w - 3, y - 1, 6.2, false, MUTE) : txt(page, f, c.h2, x + 2, y - 1, 6.2, false, MUTE);
      x += c.w;
    }
    hline(page, x0(), x0() + colW, y - 4.5, 0.9, INK);
    y -= RH + 2;
  };
  const room = (n: number) => y - n * RH > 44;
  const nextSlot = () => {
    if (lane + 1 < lanes) { lane++; y = top; drawHead(); } else newPage(false);
  };

  const byV = new Map<string, SpecRecord[]>();
  for (const r of rows) { const v = variantOf(r); (byV.get(v) ?? byV.set(v, []).get(v)!).push(r); }
  const flat = rows.length / byV.size < 2; // 타입마다 1품번(탭·나사 공구 등)이면 묶음 머리줄 없이 이어서
  // 묶음 안 비고가 모두 같으면 묶음 머리줄에 한 번만 적고 2단으로 싣는다
  const sameNote = (rs: SpecRecord[]) => (rs.length > 1 && rs[0].note && rs.every(r => r.note === rs[0].note) ? rs[0].note : '');
  const noted = (rs: SpecRecord[]) => rs.some(r => r.note) && !sameNote(rs);
  if (!flat) { const first = [...byV.values()][0]; setMode(noted(first)); }
  newPage(true);
  let used = false;
  for (const [v, rs] of byV) {
    rs.sort((a, b) => a.id_mm - b.id_mm);
    if (!flat && used) {
      const need1 = noted(rs);
      if (need1 && !one) { setMode(true); newPage(false); }
      else if (!need1 && one && rs.length >= 40) { setMode(false); newPage(false); }
    }
    used = true;
    if (!flat) {
      if (!room(4)) nextSlot();
      rect(page, x0(), y - 2.8, colW, RH, SOFT);
      txt(page, f, groupLabel(rs, v), x0() + 3, y, 7.2, true, GOLD_D);
      y -= RH;
      const sn = sameNote(rs);
      if (sn && !one) { let t = sn; while (t && tw(f, t, 6.6) > colW - 6) t = t.slice(0, -2) + '…'; txt(page, f, t, x0() + 3, y + 0.5, 6.6, false, MUTE); y -= RH - 1; }
    }
    for (const r of rs) {
      if (!room(1)) { nextSlot(); if (!flat) { txt(page, f, `${v} (계속)`, x0() + 3, y, 7, true, GOLD_D); y -= RH; } }
      let x = x0();
      for (const c of cols) {
        let s = cell(r, c.k as never);
        if (c.k === 'note') while (s && tw(f, s, FS) > c.w - 4) s = s.slice(0, -2) + '…';
        c.r ? txtR(page, f, s, x + c.w - 3, y, FS, c.k === 'd') : txt(page, f, s, x + 2, y, FS, c.k === 'no');
        x += c.w;
      }
      hline(page, x0(), x0() + colW, y - 3, 0.3, LINE);
      y -= RH;
    }
  }
  return pages;
}

// ── 앞쪽 ─────────────────────────────────────────────
function cover(p: PDFPage, f: Fonts, logo: PDFImage, title2: string, famStart: Map<string, number>) {
  // 머리: 로고 · 판 표시
  const lw = 190;
  p.drawImage(logo, { x: M, y: H - 82, width: lw, height: (lw * LOGO_H) / LOGO_W });
  txtR(p, f, 'PRODUCT CATALOG', W - M, H - 64, 9, true);
  txtR(p, f, `Edition ${edition}`, W - M, H - 78, 9, false, MUTE);
  hline(p, M, W - M, H - 100, 1.4, INK);
  // 도면
  coverDrawing(p, f, M + 62, H - 255, W - 2 * M - 124, 62);
  txt(p, f, '외형도 — 초경 드릴 (치수 기호는 본문 사이즈 표와 같습니다)', M, H - 356, 7.5, false, MUTE);
  // 제목
  const t1 = '초경 절삭공구';
  txt(p, f, t1, M, 388, 44, true);
  rect(p, M - 3, 330, tw(f, title2, 44, true) + 6, 17, HL);
  txt(p, f, title2, M, 336, 44, true);
  txt(p, f, '드릴 · 엔드밀 · 리머 · 탭', M, 304, 12);
  // 수록 내용 표
  let y = 250;
  hline(p, M, W - M, y + 14, 1.2, INK);
  txt(p, f, '수록', M, y, 8, true, MUTE); txt(p, f, '시리즈', M + 250, y, 8, true, MUTE); txt(p, f, '품번', M + 340, y, 8, true, MUTE); txtR(p, f, '쪽', W - M, y, 8, true, MUTE);
  hline(p, M, W - M, y - 7, 0.6, RULE); y -= 24;
  for (const fam of ['D', 'E', 'R', 'T']) {
    const sN = Object.keys(SERIES).filter(k => k[2] === fam).length, n = CATALOG.filter(r => r.family === fam).length;
    txt(p, f, FAM[fam][0], M, y, 12, true); txt(p, f, FAM[fam][1], M + 90, y, 8.5, false, MUTE);
    txt(p, f, String(sN), M + 250, y, 11); txt(p, f, n.toLocaleString(), M + 340, y, 11);
    txtR(p, f, String(famStart.get(fam) ?? ''), W - M, y, 11, true);
    hline(p, M, W - M, y - 9, 0.6, RULE); y -= 26;
  }
  txt(p, f, '합계', M, y, 10, true); txt(p, f, String(Object.keys(SERIES).length), M + 250, y, 11, true); txt(p, f, CATALOG.length.toLocaleString(), M + 340, y, 11, true);
  // 발
  hline(p, M, W - M, 76, 1.4, INK);
  txt(p, f, 'www.toolingsolution.ai', M, 56, 9.5, true);
  if (FACTS.email) txtR(p, f, FACTS.email, W - M, 56, 9.5);
}

// ── 뒤표지 ─────────────────────────────────────────────
function backCover(doc: PDFDocument, f: Fonts, logo: PDFImage, imgs: Map<string, PDFImage>) {
  const p = doc.addPage([W, H]);
  hline(p, M, W - M, H - 60, 1.4, INK);
  // 제품군 그림 4점
  const fams: [string, string][] = [['D', 'TSD-G'], ['E', 'TSE-G'], ['R', 'TSR-HX'], ['T', 'TST-CU']];
  const cw = (W - 2 * M - 3 * 18) / 4;
  fams.forEach(([fam, std], i) => {
    const x = M + i * (cw + 18);
    const im = imgs.get(std);
    if (im) { const ih = (cw * im.height) / im.width; p.drawImage(im, { x, y: H - 118 - ih / 2, width: cw, height: ih }); }
    hline(p, x, x + cw, H - 152, 0.6, RULE);
    txt(p, f, FAM[fam][0], x, H - 168, 10.5, true); txt(p, f, FAM[fam][1], x, H - 180, 7, false, MUTE);
  });
  // 견적 문의 — 표
  txt(p, f, '견적 문의', M, H - 250, 22, true);
  txt(p, f, '아래 세 가지를 이메일로 보내 주시면 견적서를 보내 드립니다.', M, H - 270, 9.5, false, MUTE);
  const rows: [string, string][] = [
    ['1  품번 또는 도면', '카탈로그 품번, 도면, 지금 쓰는 공구 품번 중 하나'],
    ['2  수량 · 가공 소재', '필요 수량과 깎을 소재, 받으실 곳'],
    ['3  견적 회신', '단가 · 납기 · 운송비를 적은 견적서를 이메일로 보내 드립니다'],
    ['샘플', '문의를 주시면 담당자가 안내해 드립니다'],
    ['회신', '문의를 받으면 최대한 빠르게 연락드리겠습니다'],
    ['치수', '표기 치수는 주문 전 견적서에서 다시 확인해 드립니다'],
  ];
  let y = H - 304;
  hline(p, M, W - M, y + 16, 1.2, INK);
  for (const [k, v] of rows) { txt(p, f, k, M, y, 10, true); txt(p, f, v, M + 150, y, 10); hline(p, M, W - M, y - 10, 0.6, RULE); y -= 28; }
  // 맺음
  const lw = 200;
  p.drawImage(logo, { x: M, y: 150, width: lw, height: (lw * LOGO_H) / LOGO_W });
  txt(p, f, 'www.toolingsolution.ai', M, 122, 13, true);
  if (FACTS.email) txt(p, f, FACTS.email, M, 104, 11);
  hline(p, M, W - M, 76, 1.4, INK);
  txt(p, f, `Edition ${edition}`, M, 56, 8.5, false, MUTE);
  txtR(p, f, `${Object.keys(SERIES).length}개 시리즈 · ${CATALOG.length.toLocaleString()} 품번`, W - M, 56, 8.5, false, MUTE);
}

function partNoPage(doc: PDFDocument, f: Fonts, no: number) {
  const p = doc.addPage([W, H]);
  chrome(p, f, no, '품번 읽는 법 · 규격 커버리지');
  txt(p, f, '품번 읽는 법', M, H - 80, 20, true); txt(p, f, 'How to read a part number', M, H - 96, 9, false, MUTE);
  const ex = [['TSD-G', '시리즈', 'Series'], ['5DC', '타입', 'Type'], ['08.0', '지름 (mm)', 'Diameter']];
  let x = M; const y = H - 150;
  ex.forEach(([s, a, b], i) => {
    const w = tw(f, s, 26, true);
    rect(p, x - 3, y - 8, w + 6, 10, HL); txt(p, f, s, x, y, 26, true);
    txt(p, f, a, x, y - 26, 9, true); txt(p, f, b, x, y - 38, 8, false, MUTE);
    x += w + 8; if (i < 2) { txt(p, f, '-', x, y, 26, true); x += 22; }
  });
  const codes: [string, string][] = [
    ['3D · 5D · 8D …', '가공 깊이 배수 (지름의 몇 배)'], ['…C', '오일홀(내부 급유)'], ['…I · IN', '인치 사이즈'], ['L', '롱 타입'], ['N03 · N10', '넥(목) 길이 배수'],
    ['SQ2 · SQ4', '스퀘어 엔드밀, 날 수'], ['B2', '볼 엔드밀, 날 수'], ['CR4R050', '코너R 엔드밀 4날, R0.50'], ['T05 · PB05', '테이퍼 각도 0.5° · 볼 테이퍼'],
    ['H7 · P', '리머 H7 공차 · 1/100 mm 정밀 사이즈'], ['M8 · M8P1', '미터 나사 · 가는 나사(피치)'], ['UC · UF', '유니파이 보통·가는 나사'], ['90 · 120', '스팟·모따기 각도'], ['KS10', '키시트 날폭 1.0 mm'],
  ];
  let yy = H - 220;
  txt(p, f, '타입 기호', M, yy, 11, true); yy -= 16;
  codes.forEach(([c, d], i) => { const cx = M + (i % 2) * 260, cy = yy - Math.floor(i / 2) * 16; txt(p, f, c, cx, cy, 8.5, true); txt(p, f, d, cx + 92, cy, 8.5); });
  yy -= Math.ceil(codes.length / 2) * 16 + 24;
  txt(p, f, '표 머리말', M, yy, 11, true); yy -= 16;
  [['지름 D', '공구 지름 (탭은 호칭경, 보링바는 최소 내경, 쏘·키시트는 외경)'], ['L1', '드릴 홈 길이 · 엔드밀·리머 날 길이 · 탭 나사부 길이 · 바 가공 깊이 · 쏘 두께 · 버 헤드 길이'], ['전장 L', '공구 전체 길이'], ['생크 d', '자루 지름 (공차 h6) · 슬리팅쏘는 가운데 구멍 지름'], ['날 수 Z', '절삭날 개수'], ['오일홀 ●', '내부 급유 구멍 있음']].forEach(([a, b], i) => { txt(p, f, a, M, yy - i * 15, 8.5, true); txt(p, f, b, M + 58, yy - i * 15, 8.5); });
  yy -= 6 * 15 + 16;

  // 규격 커버리지
  txt(p, f, '규격 커버리지', M, yy, 20, true); txt(p, f, 'Standard coverage — 세계 주요 규격 사이즈 범위를 통합해 수록', M, yy - 16, 9, false, MUTE);
  yy -= 44;
  const head = ['공구군', '시리즈', '품번', '지름 범위 (mm)', '0.01 mm 정밀', '인치'];
  const cx = [M, M + 90, M + 150, M + 215, M + 330, M + 420];
  head.forEach((h, i) => txt(p, f, h, cx[i], yy, 8.5, true)); hline(p, M, W - M - 14, yy - 4, 1, INK); yy -= 16;
  for (const k of ['D', 'E', 'R', 'T']) {
    const rs = CATALOG.filter(r => r.family === k);
    const ser = new Set(rs.map(r => r.std)).size;
    const fine = rs.filter(r => Math.abs(r.id_mm * 10 - Math.round(r.id_mm * 10)) > 1e-6).length;
    const inch = rs.filter(r => /I-|IN-/.test(r.no) || /"/.test(r.note ?? '') || /U[CF]/.test(r.no)).length;
    const vals = [FAM[k][0], String(ser), rs.length.toLocaleString(), `${fmtD(Math.min(...rs.map(r => r.id_mm)))} – ${fmtD(Math.max(...rs.map(r => r.id_mm)))}`, fine.toLocaleString(), inch.toLocaleString()];
    vals.forEach((v, i) => txt(p, f, v, cx[i], yy, 9, i === 0)); hline(p, M, W - M - 14, yy - 4); yy -= 15;
  }
  txt(p, f, '합계', cx[0], yy, 9, true); txt(p, f, String(Object.keys(SERIES).length), cx[1], yy, 9, true); txt(p, f, CATALOG.length.toLocaleString(), cx[2], yy, 9, true);
  yy -= 28;
  const src = new Map<string, number>(); for (const r of CATALOG) src.set(r.source, (src.get(r.source) ?? 0) + 1);
  txt(p, f, '치수 근거별 품번 수', M, yy, 11, true); yy -= 15;
  [...src.entries()].sort((a, b) => b[1] - a[1]).forEach(([s, n]) => { txt(p, f, s, M, yy, 8.5); txtR(p, f, n.toLocaleString(), M + 330, yy, 8.5, true); yy -= 13; });
  txt(p, f, '※ 치수는 규격 기준 참고치입니다. 주문 전 담당자가 도면과 대조해 확정합니다.', M, 50, 8, false, MUTE);
}

function materialPage(doc: PDFDocument, f: Fonts, no: number) {
  const p = doc.addPage([W, H]);
  chrome(p, f, no, '소재 가이드 · 절삭조건');
  txt(p, f, '소재 가이드', M, H - 80, 20, true); txt(p, f, 'Work material groups — ISO 513', M, H - 96, 9, false, MUTE);
  let y = H - 130;
  for (const m of Object.keys(MAT)) {
    rect(p, M, y - 14, 6, 26, rgb(...MAT[m]));
    txt(p, f, m, M + 14, y - 6, 18, true, rgb(...MAT[m]));
    txt(p, f, `${MAT_KO[m]}  ${MAT_EN[m]}`, M + 44, y, 10.5, true); txt(p, f, MAT_EX[m], M + 44, y - 13, 8.5, false, MUTE);
    hline(p, M, W - M - 14, y - 20); y -= 38;
  }
  y -= 14;
  txt(p, f, '절삭조건 시작값', M, y, 20, true); txt(p, f, 'Recommended starting cutting speed Vc (m/min) — 낮음 / 표준 / 높음', M, y - 16, 9, false, MUTE);
  y -= 44;
  const fams: [string, string, string][] = [['D', '드릴', '이송 f = 계수 × D (mm/rev)'], ['E', '엔드밀', '날당 이송 fz = 계수 × D (mm/tooth)'], ['R', '리머', '이송 f = 계수 × D (mm/rev)'], ['T', '탭', '이송 = 나사 피치 (1회전 1피치)']];
  const mats = Object.keys(MAT);
  const cw = (W - 2 * M - 14 - 80) / 6;
  txt(p, f, '공구', M, y, 8.5, true);
  mats.forEach((m, i) => { rect(p, M + 80 + i * cw, y - 4, cw - 4, 14, rgb(...MAT[m])); txt(p, f, `${m} ${MAT_KO[m]}`, M + 84 + i * cw, y, 7.5, true, m === 'M' ? INK : rgb(1, 1, 1)); });
  y -= 20;
  for (const [k, name, feed] of fams) {
    txt(p, f, name, M, y, 10, true);
    mats.forEach((m, i) => {
      const row = CUT_TABLE[k as 'D'][m as 'P'];
      if (!row) return;
      txt(p, f, `${row.vc[0]} / ${row.vc[1]} / ${row.vc[2]}`, M + 84 + i * cw, y, 8.5, true);
      if (k !== 'T') txt(p, f, `× ${row.k}`, M + 84 + i * cw, y - 12, 7.5, false, MUTE);
    });
    txt(p, f, feed, M, y - 24, 7.5, false, MUTE);
    hline(p, M, W - M - 14, y - 30); y -= 44;
  }
  y -= 6;
  const notes = [
    '회전수 n = 1000 × Vc ÷ (3.14 × D)  ·  이송 속도 F = n × f (드릴·리머) 또는 n × fz × Z (엔드밀)',
    '10D 이상 심공 드릴: 파일럿 구멍(2D) 선가공, 속도·이송 15–20% 낮춤, 내부 급유 필수',
    '리머 가공 여유(지름 기준) 0.1–0.3 mm · 엔드밀 측면 ap ≤ 1.5D, ae ≤ 0.3D / 홈 ap ≤ 0.5D',
    '시작값입니다 — 설비 강성 · 돌출 길이 · 절삭유에 맞춰 시가공 후 ±20% 조정하십시오.',
  ];
  for (const n of notes) { txt(p, f, '·  ' + n, M, y, 8.5); y -= 14; }
  txt(p, f, '사이트(www.toolingsolution.ai)에서 지름·소재를 넣으면 회전수·이송을 바로 계산해 드립니다.', M, y - 10, 8.5, true, GOLD_D);
}

function familyDivider(p: PDFPage, f: Fonts, no: number, fam: string, toc: Map<string, number>, art?: PDFImage) {
  chrome(p, f, no, FAM[fam][0], fam);
  if (art) { const iw = 250, ih = (iw * art.height) / art.width; p.drawImage(art, { x: W - M - 30 - iw, y: H - 108 - ih / 2, width: iw, height: ih }); }
  txt(p, f, FAM[fam][1], M, H - 104, 40, true);
  txt(p, f, FAM[fam][0], M, H - 132, 18, true, GOLD_D);
  const list = Object.keys(SERIES).filter(s => s[2] === fam);
  const n = CATALOG.filter(r => r.family === fam).length;
  txt(p, f, `${list.length}개 시리즈 · ${n.toLocaleString()} 품번`, M, H - 154, 9.5, false, MUTE);
  let y = H - 212;
  const step = Math.min(30, (H - 212 - 56) / list.length);
  const small = step < 26;
  hline(p, M, W - M - 14, y + 14, 1.2, INK);
  for (const s of list) {
    txt(p, f, s, M, y, small ? 9 : 10, true); txt(p, f, SERIES[s].name, M + 70, y, small ? 9 : 10, true);
    const use = wrap(f, SERIES[s].use, 250, 7.5)[0] ?? '';
    txt(p, f, use, M + 70, y - (small ? 9.5 : 12), small ? 7 : 8, false, MUTE);
    matDots(p, f, SERIES[s].groups.split('·').map(x => x.trim()), M + 335, y - 2, small ? 5 : 6);
    txtR(p, f, `p.${toc.get(s) ?? ''}`, W - M - 18, y, 9, true);
    hline(p, M, W - M - 14, y - step + 12); y -= step;
  }
}

/** 주문 안내 · 용어 풀이 — 사이트 /guide 와 같은 내용 (lib/guide.ts). 표가 쪽 경계에서 잘리지 않게 줄 단위로 넘긴다. */
function guidePages(doc: PDFDocument, f: Fonts) {
  const g = GUIDE.ko;
  let p!: PDFPage, y = 0;
  const open = (cont: boolean) => { p = doc.addPage([W, H]); chrome(p, f, doc.getPageCount(), `${g.title}${cont ? '  (계속)' : ''}`); y = H - 84; };
  const need = (h: number) => { if (y - h < 62) open(true); };
  const h2 = (t: string) => { need(60); y -= 10; txt(p, f, t, M, y, 13, true); hline(p, M, W - M - 14, y - 6, 1, INK); y -= 22; };
  const rows = (items: [string, string][], kw: number) => {
    for (const [a, b] of items) {
      const la = wrap(f, a, kw - 8, 8.5, true), lb = wrap(f, b, W - 2 * M - 14 - kw, 8.5);
      const h = Math.max(la.length, lb.length) * 12 + 5;
      need(h);
      la.forEach((l, i) => txt(p, f, l, M, y - i * 12, 8.5, true));
      lb.forEach((l, i) => txt(p, f, l, M + kw, y - i * 12, 8.5));
      y -= h; hline(p, M, W - M - 14, y + 7, 0.3);
    }
  };
  open(false);
  txt(p, f, g.title, M, y, 20, true); y -= 20;
  for (const l of wrap(f, g.lead, W - 2 * M - 14, 9)) { txt(p, f, l, M, y, 9, false, MUTE); y -= 13; }
  h2(g.hSteps); rows(g.steps, 96);
  h2(g.hTerms); rows(g.terms, 96);
  h2(g.hTell); for (const t of g.tell) { need(14); txt(p, f, `·  ${t}`, M, y, 8.5); y -= 13; }
  h2(g.hGloss); rows(g.gloss, 150);
  need(20); y -= 4; txt(p, f, `${g.ask}  www.toolingsolution.ai`, M, y, 8.5, false, MUTE);
}

async function images(doc: PDFDocument, only?: string): Promise<Map<string, PDFImage>> {
  const map = new Map<string, PDFImage>();
  let sharp: ((b: Buffer) => { resize: (w: number) => { jpeg: (o: object) => { toBuffer: () => Promise<Buffer> } }; flatten: (o: object) => unknown }) | null = null;
  try { sharp = (await import('sharp')).default as never; } catch { sharp = null; }
  for (const std of only ? [only] : Object.keys(SERIES)) {
    const file = path.join(ROOT, 'public/catalog', `${std.toLowerCase()}.png`);
    if (!fs.existsSync(file)) continue;
    const buf = fs.readFileSync(file);
    try {
      if (sharp) {
        const s = (sharp as unknown as (b: Buffer) => { flatten: (o: object) => { resize: (w: number) => { jpeg: (o: object) => { toBuffer: () => Promise<Buffer> } } } })(buf);
        map.set(std, await doc.embedJpg(await s.flatten({ background: '#ffffff' }).resize(900).jpeg({ quality: 82 }).toBuffer()));
      } else map.set(std, await doc.embedPng(buf));
    } catch { /* 그림 없이 진행 */ }
  }
  return map;
}

async function main() {
  fs.mkdirSync(path.join(OUT_DIR, 'pdf'), { recursive: true });
  const t0 = Date.now();
  // 전체판
  const { doc, f, logo } = await newDoc('Tooling Solution Product Catalog');
  const imgs = await images(doc);
  const coverPage = doc.addPage([W, H]);
  const tocPage = doc.addPage([W, H]);
  let no = 3;
  partNoPage(doc, f, no++);
  materialPage(doc, f, no++);
  const toc = new Map<string, number>();
  const famStart = new Map<string, number>();
  const dividers: { fam: string; page: PDFPage; no: number }[] = [];
  for (const fam of ['D', 'E', 'R', 'T']) {
    famStart.set(fam, no);
    dividers.push({ fam, page: doc.addPage([W, H]), no }); no++; // 자리 — 시리즈 쪽 번호가 정해진 뒤 그린다
    for (const std of Object.keys(SERIES).filter(s => s[2] === fam)) {
      toc.set(std, no);
      const start = no;
      no += drawSeries(doc, f, std, imgs.get(std), () => start);
    }
  }
  // 구분 쪽 (자리에 다시 그리기)
  const famArt: Record<string, string> = { D: 'TSD-G', E: 'TSE-G', R: 'TSR-HX', T: 'TST-CU' };
  for (const d of dividers) familyDivider(d.page, f, d.no, d.fam, toc, imgs.get(famArt[d.fam]));
  cover(coverPage, f, logo, '종합 카탈로그', famStart);
  // 목차
  chrome(tocPage, f, 2, '목차 Contents');
  txt(tocPage, f, '목차', M, H - 80, 20, true); txt(tocPage, f, 'Contents', M, H - 96, 9, false, MUTE);
  const items: [string, string, number, boolean][] = [['품번 읽는 법 · 규격 커버리지', '', 3, true], ['소재 가이드 · 절삭조건', '', 4, true]];
  for (const fam of ['D', 'E', 'R', 'T']) {
    items.push([`${FAM[fam][0]}  ${FAM[fam][1]}`, '', famStart.get(fam)!, true]);
    for (const s2 of Object.keys(SERIES).filter(x => x[2] === fam)) items.push([s2, SERIES[s2].name, toc.get(s2)!, false]);
  }
  const colW2 = (W - 2 * M - 14 - 24) / 2;
  const perCol = Math.ceil(items.length / 2);
  items.forEach(([a, b, n, bold], i) => {
    const col = i < perCol ? 0 : 1;
    const x = M + col * (colW2 + 24);
    const yy = H - 128 - (i % perCol) * Math.min(17.5, (H - 128 - 62) / Math.max(1, perCol - 1));
    txt(tocPage, f, a, x, yy, bold ? 9.5 : 8.5, bold);
    if (b) txt(tocPage, f, b, x + 58, yy, 8.5);
    txtR(tocPage, f, String(n), x + colW2, yy, 8.5, true);
    hline(tocPage, x, x + colW2, yy - 5, 0.3);
  });
  guidePages(doc, f);
  // 뒤표지
  backCover(doc, f, logo, imgs);
  const bytes = await doc.save({ useObjectStreams: true });
  fs.writeFileSync(path.join(OUT_DIR, 'Tooling-Solution-Catalog.pdf'), bytes);
  console.log(`[catalog-pdf] 전체판 ${doc.getPageCount()}쪽 · ${CATALOG.length} 품번 · ${(bytes.length / 1048576).toFixed(1)}MB · ${((Date.now() - t0) / 1000).toFixed(1)}s`);

  // 시리즈별
  for (const std of Object.keys(SERIES)) {
    const s = await newDoc(`${std} ${SERIES[std].name} — Tooling Solution`);
    const im = await images(s.doc, std).then(m => m.get(std)).catch(() => undefined);
    drawSeries(s.doc, s.f, std, im, () => 1);
    fs.writeFileSync(path.join(OUT_DIR, 'pdf', `${std}.pdf`), await s.doc.save({ useObjectStreams: true }));
  }
  console.log(`[catalog-pdf] 시리즈별 ${Object.keys(SERIES).length}개 · ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  if (MISSING.size) console.warn(`[catalog-pdf] 글꼴에 없는 글자 ${MISSING.size}개를 ?로 표시: ${[...MISSING].join(' ')} — scripts/fonts 글꼴에 추가 필요`);
}

main().catch(e => { console.error('[catalog-pdf] 실패', e); process.exit(1); });
