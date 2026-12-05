// Proforma Invoice PDF (서버 전용) — 판매자: Grit Corporation (Tooling Solution). 통화 USD, 100% 선불 T/T, 유효 30일 (대표 결정 2026-11-27).
// 입금 계좌는 Vercel 환경 변수 PI_BANK_* 로 넣는다 (코드에 적지 않는다). 없으면 «별도 안내» 문구.
// 계좌 둘 (2026-12-03 우리은행 개설): 외화 PI(USD·EUR·JPY·CNY) → PI_BANK_ACCOUNT(외화보통예금), 원화 PI → PI_BANK_ACCOUNT_KRW(기업자유예금).
import { SITE_URL } from '@/app/site';
import { FACTS } from './facts';
import { LOGO_PNG_B64, LOGO_W, LOGO_H } from './brandLogo';
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { incotermOf, type Currency, type Inquiry, type Quote } from './inquiries';
import { kg, quoteWeight } from './piWeight';

export const SELLER = {
  name: 'Grit Corporation',
  brand: 'Tooling Solution',
  address: 'Building B, 28, Jori 2-gil, Geumjeong-gu, Busan, Republic of Korea',
  email: FACTS.email,
  web: SITE_URL.replace(/^https?:\/\//, ''),
};

export function bankLines(currency: Currency = 'USD'): string[] {
  const e = process.env;
  // 원화 PI는 원화 계좌(없으면 외화 계좌), 외화 PI는 외화 계좌
  const account = currency === 'KRW' ? (e.PI_BANK_ACCOUNT_KRW || e.PI_BANK_ACCOUNT) : e.PI_BANK_ACCOUNT;
  const rows: [string, string | undefined][] = [
    ['Beneficiary', e.PI_BANK_BENEFICIARY],
    ['Bank', e.PI_BANK_NAME],
    ['Bank address', e.PI_BANK_ADDRESS],
    ['SWIFT / BIC', e.PI_BANK_SWIFT],
    ['Account No.', account],
  ];
  const have = rows.filter(([, v]) => v && v.trim());
  return have.length ? have.map(([k, v]) => `${k}: ${v!.trim()}`) : ['Bank details will be provided separately by email.'];
}

/** 표준 글꼴(WinAnsi)로 쓸 수 없는 글자 → 비슷한 글자 또는 ? (PI는 영문으로 작성) */
export const winAnsi = (s: string) =>
  (s ?? '')
    .replace(/[×✕]/g, 'x').replace(/[–—]/g, '-').replace(/[“”«»]/g, '"').replace(/[‘’]/g, "'").replace(/±/g, '+/-').replace(/…/g, '...')
    .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, '?');

export const CURRENCIES: Currency[] = ['KRW', 'USD', 'JPY', 'CNY', 'EUR'];
export const CUR_KO: Record<Currency, string> = { KRW: '원화', USD: '달러', JPY: '엔화', CNY: '위안화', EUR: '유로' };
/** 소수점 — 원화·엔화는 정수, 나머지는 2자리 */
export const curDigits = (c: Currency = 'USD') => (c === 'KRW' || c === 'JPY' ? 0 : 2);
export const money = (n: number, c: Currency = 'USD') => n.toLocaleString('en-US', { minimumFractionDigits: curDigits(c), maximumFractionDigits: curDigits(c) });
export const quoteTotal = (q: Quote) => q.items.reduce((a, it) => a + it.qty * it.price, 0);
/** 환율이 필요한데 비어 있는지 (원화로 넣고 다른 통화 PI) */
export const needsRate = (q: Quote) => q.base === 'KRW' && q.currency !== 'KRW' && !(q.rate && q.rate > 0);
/**
 * PI에 들어가는 견적 — 원화 단가를 «1 통화 = rate 원»으로 나눠 그 통화 단가로 (단가를 먼저 반올림해 금액·합계가 PI 안에서 맞게).
 * 원화 PI이거나 예전 견적(base 없음)은 그대로.
 */
export function piQuote(q: Quote): Quote {
  if (q.base !== 'KRW' || q.currency === 'KRW') return q;
  const r = q.rate && q.rate > 0 ? q.rate : NaN;
  const d = 10 ** curDigits(q.currency);
  return { ...q, items: q.items.map(it => ({ ...it, price: Math.round((it.price / r) * d) / d })) };
}

const fmtDate = (d: Date) => d.toISOString().slice(0, 10);

export async function buildPiPdf(inq: Inquiry, q0: Quote, piNo: string, issued = new Date()): Promise<Uint8Array> {
  if (needsRate(q0)) throw new Error('적용 환율을 넣어 주세요');
  const q = piQuote(q0);
  const cur = q.currency;
  const doc = await PDFDocument.create();
  doc.setTitle(`Proforma Invoice ${piNo}`);
  doc.setAuthor(`${SELLER.name} (${SELLER.brand})`);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  let page = doc.addPage([595.28, 841.89]); // A4
  const ink = rgb(0.11, 0.12, 0.13);
  const mut = rgb(0.36, 0.36, 0.38);
  const accent = rgb(0.78, 0.29, 0.12);
  const M = 48;
  let y = 790;

  const text = (p: PDFPage, s: string, x: number, yy: number, size = 9.5, f: PDFFont = font, color = ink) =>
    p.drawText(winAnsi(s), { x, y: yy, size, font: f, color });
  const wrap = (s: string, width: number, size = 9.5, f: PDFFont = font): string[] => {
    const out: string[] = [];
    for (const para of winAnsi(s).split('\n')) {
      let line = '';
      for (const w of para.split(' ')) {
        const t = line ? `${line} ${w}` : w;
        if (f.widthOfTextAtSize(t, size) > width && line) { out.push(line); line = w; } else line = t;
      }
      out.push(line);
    }
    return out;
  };

  // 머리
  const logo = await doc.embedPng(Buffer.from(LOGO_PNG_B64, 'base64'));
  const logoW = 165;
  page.drawImage(logo, { x: M - 2, y: y - 7, width: logoW, height: (logoW * LOGO_H) / LOGO_W });
  text(page, 'PROFORMA INVOICE', 595.28 - M - bold.widthOfTextAtSize('PROFORMA INVOICE', 16), y + 2, 16, bold, accent);
  y -= 20;
  text(page, `${SELLER.name}  |  ${SELLER.address}`, M, y, 8.5, font, mut);
  y -= 11;
  text(page, `${SELLER.email}  |  ${SELLER.web}`, M, y, 8.5, font, mut);
  y -= 10;
  page.drawLine({ start: { x: M, y }, end: { x: 595.28 - M, y }, thickness: 1.5, color: ink });

  // 번호·날짜 / 구매자
  y -= 22;
  const valid = new Date(issued.getTime() + q.validDays * 86400_000);
  const left = [
    ['PI No.', piNo], ['Date of issue', fmtDate(issued)], ['Valid until', fmtDate(valid)], ['Your reference', inq.no],
  ];
  left.forEach(([k, v], i) => { text(page, k, M, y - i * 14, 9, font, mut); text(page, v, M + 90, y - i * 14, 9.5, bold); });
  const bx = 320;
  text(page, 'BUYER', bx, y, 9, bold, mut);
  const country = (() => { try { return inq.country ? new Intl.DisplayNames(['en'], { type: 'region' }).of(inq.country) ?? '' : ''; } catch { return ''; } })();
  const addr = inq.form.address ? wrap(inq.form.address, 595.28 - M - bx, 9.5) : [];
  const buyer = [inq.form.company, inq.form.name, ...addr, inq.form.email, inq.form.phone, country].filter(Boolean);
  buyer.forEach((s, i) => text(page, s, bx, y - 14 - i * 13, 9.5, i === 0 && inq.form.company ? bold : font));
  y -= Math.max(4 * 14, 14 + buyer.length * 13) + 18;

  // 품목 표
  // 순중량(Net kg) 칸 — 품목 설명의 규격·재질로 자동 계산 (lib/piWeight). 못 읽은 품목은 «-»
  const cols = { no: M, desc: M + 26, wt: 292, qty: 350, unit: 410, amt: 595.28 - M };
  const qw = quoteWeight(q.items);
  page.drawRectangle({ x: M, y: y - 6, width: 595.28 - 2 * M, height: 20, color: rgb(0.11, 0.12, 0.13) });
  const white = rgb(1, 1, 1);
  text(page, 'No.', cols.no + 4, y, 8.5, bold, white);
  text(page, 'Description', cols.desc, y, 8.5, bold, white);
  text(page, 'Net kg', cols.wt, y, 8.5, bold, white);
  text(page, 'Qty (pcs)', cols.qty, y, 8.5, bold, white);
  text(page, 'Unit price', cols.unit, y, 8.5, bold, white);
  const amtHead = `Amount (${cur})`;
  text(page, amtHead, cols.amt - bold.widthOfTextAtSize(amtHead, 8.5) - 4, y, 8.5, bold, white);
  y -= 22;
  q.items.forEach((it, i) => {
    if (y < 110) { page = doc.addPage([595.28, 841.89]); y = 790; } // 품목이 많으면 다음 쪽
    const lines = wrap(it.desc, cols.wt - cols.desc - 8, 9.5);
    text(page, String(i + 1), cols.no + 4, y, 9.5);
    lines.forEach((l, j) => text(page, l, cols.desc, y - j * 12, 9.5));
    const w = qw.lines[i];
    text(page, w ? kg(w.total_kg) : '-', cols.wt, y, 9.5, font, w ? ink : mut);
    text(page, it.qty.toLocaleString('en-US'), cols.qty, y, 9.5);
    text(page, money(it.price, cur), cols.unit, y, 9.5);
    const amt = money(it.qty * it.price, cur);
    text(page, amt, cols.amt - font.widthOfTextAtSize(amt, 9.5) - 4, y, 9.5);
    y -= (Math.max(1, lines.length) - 1) * 12 + 8;
    page.drawLine({ start: { x: M, y }, end: { x: 595.28 - M, y }, thickness: 0.5, color: rgb(0.83, 0.83, 0.84) });
    y -= 14;
  });
  if (y < 330) { page = doc.addPage([595.28, 841.89]); y = 790; }
  y -= 6;
  const total = `${cur} ${money(quoteTotal(q), cur)}`;
  text(page, `TOTAL (${incotermOf(q).short})`, cols.unit - 40, y, 10, bold);
  text(page, total, cols.amt - bold.widthOfTextAtSize(total, 11) - 4, y, 11, bold, accent);
  y -= 16;
  // 무게 — 순중량은 계산값(추정), 포장 포함 총중량은 포장 후 확정
  const netLine = qw.lines.some(Boolean)
    ? `Net weight (est.): ${kg(qw.total_kg)} kg${qw.unknown ? ` + ${qw.unknown} item(s) to be confirmed` : ''}  |  Gross weight: confirmed at packing`
    : 'Net / gross weight: confirmed at packing';
  text(page, netLine, M, y, 8.5, font, mut);
  y -= 22;

  // 조건
  text(page, 'TERMS', M, y, 9, bold, mut);
  y -= 14;
  const terms = [
    ['Incoterms', incotermOf(q).isDefault ? 'EXW Busan, Korea (freight can be quoted on request)' : incotermOf(q).full],
    ['Payment', '100% T/T in advance'],
    ['Lead time', q.leadTime || 'To be confirmed'],
    ['Validity', `${q.validDays} days from the date of issue`],
    ['Currency', cur],
  ];
  terms.forEach(([k, v]) => { text(page, k, M, y, 9, font, mut); wrap(v, 380).forEach((l, j) => text(page, l, M + 90, y - j * 12, 9.5)); y -= 14; });
  y -= 10;
  text(page, 'BANK DETAILS (T/T)', M, y, 9, bold, mut);
  y -= 14;
  bankLines(cur).forEach(l => { text(page, l, M, y, 9.5); y -= 13; });
  y -= 6;
  const notes = [
    'Bank charges outside Korea are for the buyer\'s account. Please quote the PI No. as the payment reference.',
    'Production starts after receipt of payment. Defective or mis-shipped parts are replaced free of charge if reported within 7 days of receipt.',
  ];
  notes.forEach(n => wrap(n, 595.28 - 2 * M, 8.5).forEach(l => { text(page, l, M, y, 8.5, font, mut); y -= 11; }));

  // 서명란
  if (y < 70) { page = doc.addPage([595.28, 841.89]); y = 790; }
  y = Math.min(y - 24, 120);
  page.drawLine({ start: { x: 360, y }, end: { x: 595.28 - M, y }, thickness: 0.8, color: ink });
  text(page, `For and on behalf of ${SELLER.name}`, 360, y - 12, 8.5, font, mut);
  text(page, 'Sihyung Song, CEO', 360, y - 24, 9, bold);

  return doc.save();
}
