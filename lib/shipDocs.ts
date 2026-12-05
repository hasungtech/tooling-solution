// 선적 서류 PDF (서버 전용) — Commercial Invoice · Packing List. 견적(PI)과 같은 품목·단가로 만들고,
// 담당자는 포장 후 박스 수·총중량(Gross)·박스 치수만 넣는다. 순중량은 lib/piWeight 계산값.
// HS 코드는 재질로 미리 채운다 (고무 4016.93 · PTFE 3926.90) — 담당자가 바꿀 수 있다.
import { LOGO_PNG_B64, LOGO_W, LOGO_H } from './brandLogo';
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { incotermOf, type Inquiry, type Quote, type ShipInfo } from './inquiries';
import { money, needsRate, piQuote, quoteTotal, SELLER, winAnsi } from './pi';
import { isCharge, kg, quoteWeight } from './piWeight';

export const ciNoOf = (no: string) => no.replace(/^(?:TS|OR)-/, 'CI-');
export const plNoOf = (no: string) => no.replace(/^(?:TS|OR)-/, 'PL-');

/** 재질로 HS 코드 제안 — PTFE만이면 플라스틱, 나머지는 가황 고무 실 */
export function hsGuess(q: Quote | undefined): string {
  const descs = (q?.items ?? []).map(i => i.desc.toUpperCase());
  if (descs.length && descs.every(d => /\bPTFE\b/.test(d))) return '3926.90';
  if (descs.some(d => /\bPTFE\b/.test(d))) return '4016.93 / 3926.90 (PTFE items)';
  return '4016.93';
}

type Kind = 'ci' | 'pl';

export async function buildShipPdf(kind: Kind, inq: Inquiry, q0: Quote, ship: ShipInfo, issued = new Date()): Promise<Uint8Array> {
  if (kind === 'ci' && needsRate(q0)) throw new Error('적용 환율을 넣어 주세요');
  const q = needsRate(q0) ? q0 : piQuote(q0);
  const cur = q.currency;
  const title = kind === 'ci' ? 'COMMERCIAL INVOICE' : 'PACKING LIST';
  const docNo = kind === 'ci' ? ciNoOf(inq.no) : plNoOf(inq.no);
  const doc = await PDFDocument.create();
  doc.setTitle(`${kind === 'ci' ? 'Commercial Invoice' : 'Packing List'} ${docNo}`);
  doc.setAuthor(`${SELLER.name} (${SELLER.brand})`);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  let page = doc.addPage([595.28, 841.89]);
  const W = 595.28, M = 48;
  const ink = rgb(0.11, 0.12, 0.13), mut = rgb(0.36, 0.36, 0.38), accent = rgb(0.78, 0.29, 0.12);
  const text = (p: PDFPage, s: string, x: number, y: number, size = 9.5, f: PDFFont = font, color = ink) => p.drawText(winAnsi(s), { x, y, size, font: f, color });
  const wrap = (s: string, width: number, size = 9.5): string[] => {
    const out: string[] = [];
    for (const para of winAnsi(s).split('\n')) {
      let line = '';
      for (const w of para.split(' ')) { const t = line ? `${line} ${w}` : w; if (font.widthOfTextAtSize(t, size) > width && line) { out.push(line); line = w; } else line = t; }
      out.push(line);
    }
    return out;
  };
  let y = 790;
  const logo = await doc.embedPng(Buffer.from(LOGO_PNG_B64, 'base64'));
  page.drawImage(logo, { x: M - 2, y: y - 7, width: 165, height: (165 * LOGO_H) / LOGO_W });
  text(page, title, W - M - bold.widthOfTextAtSize(title, 16), y + 2, 16, bold, accent);
  y -= 20; text(page, `${SELLER.name}  |  ${SELLER.address}`, M, y, 8.5, font, mut);
  y -= 11; text(page, `${SELLER.email}  |  ${SELLER.web}`, M, y, 8.5, font, mut);
  y -= 10; page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 1.5, color: ink });

  y -= 22;
  const piNo = inq.no.replace(/^(?:TS|OR)-/, 'PI-');
  const left: [string, string][] = [
    [kind === 'ci' ? 'Invoice No.' : 'Packing List No.', docNo], ['Date', issued.toISOString().slice(0, 10)], ['PI No.', piNo],
    ['Shipment date', ship.shipDate || 'TBA'], ['Incoterms', incotermOf(q).full], ['Country of origin', 'Republic of Korea'], ['HS code', ship.hs || hsGuess(q)],
  ];
  left.forEach(([k, v], i) => { text(page, k, M, y - i * 14, 9, font, mut); text(page, v, M + 95, y - i * 14, 9.5, bold); });
  const bx = 330;
  text(page, 'SHIPPER / EXPORTER', bx, y, 9, bold, mut);
  [SELLER.name, SELLER.address].flatMap(s => wrap(s, W - M - bx)).forEach((s, i) => text(page, s, bx, y - 13 - i * 12, 9.5, i === 0 ? bold : font));
  const cy = y - 13 - 3 * 12 - 10;
  text(page, 'CONSIGNEE / BUYER', bx, cy, 9, bold, mut);
  const country = (() => { try { return inq.country ? new Intl.DisplayNames(['en'], { type: 'region' }).of(inq.country) ?? '' : ''; } catch { return ''; } })();
  const buyer = [inq.form.company, inq.form.name, ...(inq.form.address ? wrap(inq.form.address, W - M - bx) : []), inq.form.phone, country].filter(Boolean);
  buyer.forEach((s, i) => text(page, s, bx, cy - 13 - i * 12, 9.5, i === 0 && inq.form.company ? bold : font));
  y = Math.min(y - left.length * 14, cy - 13 - buyer.length * 12) - 16;

  // 품목 표
  // 포장 명세서에는 물건만 — 운임·수수료 줄은 상업 송장에만
  const rows = kind === 'ci' ? q.items : q.items.filter(i => !isCharge(i.desc));
  const qw = quoteWeight(rows);
  const cols = kind === 'ci'
    ? { no: M, desc: M + 26, a: 330, b: 400, c: W - M }
    : { no: M, desc: M + 26, a: 400, b: 470, c: W - M };
  page.drawRectangle({ x: M, y: y - 6, width: W - 2 * M, height: 20, color: ink });
  const white = rgb(1, 1, 1);
  const head = kind === 'ci' ? ['Qty (pcs)', 'Unit price', `Amount (${cur})`] : ['Qty (pcs)', 'Net kg', ''];
  text(page, 'No.', cols.no + 4, y, 8.5, bold, white); text(page, 'Description of goods', cols.desc, y, 8.5, bold, white);
  text(page, head[0], cols.a, y, 8.5, bold, white); text(page, head[1], cols.b, y, 8.5, bold, white);
  if (head[2]) text(page, head[2], cols.c - bold.widthOfTextAtSize(head[2], 8.5) - 4, y, 8.5, bold, white);
  y -= 22;
  rows.forEach((it, i) => {
    if (y < 110) { page = doc.addPage([595.28, 841.89]); y = 790; } // 품목이 많으면 다음 쪽
    const lines = wrap(it.desc, cols.a - cols.desc - 8);
    text(page, String(i + 1), cols.no + 4, y);
    lines.forEach((l, j) => text(page, l, cols.desc, y - j * 12));
    text(page, it.qty.toLocaleString('en-US'), cols.a, y);
    if (kind === 'ci') {
      text(page, money(it.price, cur), cols.b, y);
      const amt = money(it.qty * it.price, cur); text(page, amt, cols.c - font.widthOfTextAtSize(amt, 9.5) - 4, y);
    } else {
      const w = qw.lines[i]; text(page, w ? kg(w.total_kg) : '-', cols.b, y, 9.5, font, w ? ink : mut);
    }
    y -= (Math.max(1, lines.length) - 1) * 12 + 8;
    page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.5, color: rgb(0.83, 0.83, 0.84) });
    y -= 14;
  });
  if (y < 230) { page = doc.addPage([595.28, 841.89]); y = 790; }
  y -= 4;
  const totalQty = rows.filter(i => !isCharge(i.desc)).reduce((a, i) => a + i.qty, 0).toLocaleString('en-US');
  text(page, 'TOTAL', cols.desc, y, 10, bold); text(page, totalQty, cols.a, y, 10, bold);
  if (kind === 'ci') { const t = `${cur} ${money(quoteTotal(q), cur)}`; text(page, t, cols.c - bold.widthOfTextAtSize(t, 11) - 4, y, 11, bold, accent); }
  else text(page, kg(qw.total_kg), cols.b, y, 10, bold);
  y -= 24;

  // 포장
  text(page, 'PACKING', M, y, 9, bold, mut); y -= 14;
  const pack: [string, string][] = [
    ['Packages', ship.cartons ? `${ship.cartons} carton(s)` : 'TBA'],
    ['Net weight', `${kg(qw.total_kg)} kg${qw.unknown ? ` (+ ${qw.unknown} item(s) not calculated)` : ''}`],
    ['Gross weight', ship.grossKg ? `${kg(ship.grossKg)} kg` : 'TBA'],
    ['Dimensions', ship.dims || 'TBA'],
    ['Shipping marks', ship.marks || `${inq.form.company || inq.form.name} / ${piNo} / Made in Korea`],
  ];
  pack.forEach(([k, v]) => { text(page, k, M, y, 9, font, mut); wrap(v, 380).forEach((l, j) => text(page, l, M + 95, y - j * 12)); y -= 14; });
  y -= 8;
  if (kind === 'ci') {
    text(page, `Payment: 100% T/T in advance (received).  Currency: ${cur}.`, M, y, 8.5, font, mut); y -= 11;
    text(page, 'We hereby certify that this invoice is true and correct and that the goods are of Korean origin.', M, y, 8.5, font, mut);
  }
  y = Math.min(y - 30, 120);
  page.drawLine({ start: { x: 360, y }, end: { x: W - M, y }, thickness: 0.8, color: ink });
  text(page, `For and on behalf of ${SELLER.name}`, 360, y - 12, 8.5, font, mut);
  text(page, 'Sihyung Song, CEO', 360, y - 24, 9, bold);
  return doc.save();
}
