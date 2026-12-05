// XLSX → 텍스트 변환 (서버 전용).
// 발주서·규격표 엑셀을 CSV 유사 텍스트로 펼쳐 모델에 전달한다.
// 열 이름이 제각각인 실제 발주서의 열 매핑은 모델이 담당한다.

import { inflateRawSync } from 'node:zlib';
import ExcelJS from 'exceljs';

const MAX_SHEETS = 3;
const MAX_ROWS = 300;
const MAX_CHARS = 60_000;
// 입력 크기 상한 — base64 기준 ~4MB(디코드 ~3MB). 이것만으로는 zip bomb을 못 막는다(3MB가 수 GB로 풀린다).
const MAX_B64 = 4_000_000;
const MAX_CELLS = 20_000;
// 압축 해제 상한 — 실제 xlsx 발주서는 수 MB면 충분하다
const MAX_UNZIPPED = 40 * 1024 * 1024;
const MAX_ENTRIES = 1000;

/**
 * zip bomb 차단 — ExcelJS가 통째로 풀기 전에, 각 항목을 출력 상한을 건 채 직접 풀어 본다.
 * zip 안의 "압축 해제 크기" 표기는 거짓일 수 있어 믿지 않고, inflate의 maxOutputLength로 실제 출력을 자른다.
 */
export function assertSafeZip(buf: Buffer): void {
  const fail = (why: string): never => {
    throw new Error(`unsafe zip: ${why}`);
  };
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) fail('no end record');
  const count = buf.readUInt16LE(eocd + 10);
  const cdOffset = buf.readUInt32LE(eocd + 16);
  if (count === 0xffff || cdOffset === 0xffffffff) fail('zip64');
  if (count > MAX_ENTRIES) fail('too many entries');
  let p = cdOffset;
  let budget = MAX_UNZIPPED;
  for (let n = 0; n < count; n++) {
    if (p + 46 > buf.length || buf.readUInt32LE(p) !== 0x02014b50) fail('bad directory');
    const method = buf.readUInt16LE(p + 10);
    const csize = buf.readUInt32LE(p + 20);
    const lho = buf.readUInt32LE(p + 42);
    p += 46 + buf.readUInt16LE(p + 28) + buf.readUInt16LE(p + 30) + buf.readUInt16LE(p + 32);
    if (lho + 30 > buf.length || buf.readUInt32LE(lho) !== 0x04034b50) fail('bad local header');
    const start = lho + 30 + buf.readUInt16LE(lho + 26) + buf.readUInt16LE(lho + 28);
    const data = buf.subarray(start, start + csize);
    if (data.length < csize) fail('truncated');
    if (budget <= 0) fail('too large');
    let out = 0;
    if (method === 0) out = csize;
    else if (method === 8) {
      try {
        out = inflateRawSync(data, { maxOutputLength: budget }).length;
      } catch {
        fail('too large or corrupt');
      }
    } else fail('unsupported compression');
    budget -= out;
    if (budget < 0) fail('too large');
  }
}

type CellObj = {
  result?: unknown;
  richText?: { text: string }[];
  text?: string;
  hyperlink?: string;
  formula?: string;
};

function cellToString(v: unknown): string {
  if (v == null) return '';
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === 'object') {
    const o = v as CellObj;
    if (o.richText) return o.richText.map(t => t.text).join('');
    if (o.result != null) return cellToString(o.result);
    if (o.text != null) return String(o.text);
    if (o.hyperlink) return String(o.hyperlink);
    return '';
  }
  return String(v);
}

export async function xlsxToText(base64: string): Promise<string> {
  if (typeof base64 !== 'string' || base64.length > MAX_B64) {
    throw new Error('xlsx too large');
  }
  const buf = Buffer.from(base64, 'base64');
  assertSafeZip(buf);
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf as unknown as ArrayBuffer);

  const parts: string[] = [];
  let cellBudget = MAX_CELLS;
  for (const ws of wb.worksheets.slice(0, MAX_SHEETS)) {
    const rows: string[] = [];
    let truncated = false;
    ws.eachRow({ includeEmpty: false }, (row, n) => {
      if (n > MAX_ROWS || cellBudget <= 0) {
        truncated = true;
        return;
      }
      const raw = (row.values as unknown[]).slice(1);
      cellBudget -= raw.length;
      const cells = raw.map(cellToString);
      rows.push(cells.join(', '));
    });
    if (rows.length) {
      parts.push(`[시트: ${ws.name}]${truncated ? ` (${MAX_ROWS}행 초과 — 일부 생략)` : ''}\n${rows.join('\n')}`);
    }
  }
  const text = parts.join('\n\n');
  if (!text.trim()) throw new Error('empty workbook');
  return text.slice(0, MAX_CHARS);
}
