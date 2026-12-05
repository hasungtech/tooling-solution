// 사내 규격 확정본 CSV → 카탈로그 임포터.
//
//   npm run import:catalog                     # data/catalog/specs.csv 임포트
//   npm run import:catalog -- path/to/file.csv # 경로 지정
//
// CSV 스키마 (헤더 필수):
//   key,std,family,no,id_mm,w_mm,source,verified[,note]
//   예: P22,JIS B2401,P,P22,21.8,2.4,사내 확정 2026-08,true,
//
// 결과: lib/catalog/imported.json 생성.
// 런타임 병합 규칙(lib/catalog/data.ts): 임포트 레코드가 같은 key의 표 정의값을
// 덮어쓰고, 새 key는 추가된다. 즉 임포트가 항상 우선한다.

import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { Family, SpecRecord, Standard } from '../lib/catalog/types';

// Record로 두면 Standard·Family 타입에 값이 늘어날 때 여기서 타입 오류가 나서 허용 목록이 뒤처지지 않는다
const STANDARDS = Object.keys({
  'JIS B2401': 1, 'KS B 2805': 1, AS568: 1, 'ISO 3601': 1, 'S series': 1, Metric: 1,
} satisfies Record<Standard, 1>) as Standard[];
const FAMILIES = Object.keys({ P: 1, G: 1, V: 1, S: 1, AS: 1, M: 1 } satisfies Record<Family, 1>) as Family[];

/** 따옴표 필드를 지원하는 최소 CSV 파서 */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuote = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuote) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; }
        else inQuote = false;
      } else cell += ch;
    } else if (ch === '"') inQuote = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.some(c => c.trim() !== '')) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some(c => c.trim() !== '')) rows.push(row);
  return rows;
}

function main() {
  const argPath = process.argv[2];
  const csvPath = path.resolve(argPath || path.join('data', 'catalog', 'specs.csv'));
  const outPath = path.resolve(path.join('lib', 'catalog', 'imported.json'));

  let raw: string;
  try {
    raw = readFileSync(csvPath, 'utf8');
  } catch {
    console.error(`CSV를 찾을 수 없습니다: ${csvPath}`);
    console.error('사내 확정본을 data/catalog/specs.csv 로 저장한 뒤 다시 실행하세요.');
    console.error('스키마 예시는 data/catalog/specs.sample.csv 참고.');
    process.exit(1);
  }

  const rows = parseCsv(raw.replace(/^﻿/, '')); // BOM 제거
  if (!rows.length) {
    console.error('빈 CSV입니다.');
    process.exit(1);
  }

  const header = rows[0].map(h => h.trim().toLowerCase());
  const idx = (name: string) => header.indexOf(name);
  const required = ['key', 'std', 'family', 'no', 'id_mm', 'w_mm', 'source', 'verified'];
  const missing = required.filter(c => idx(c) < 0);
  if (missing.length) {
    console.error(`헤더 누락: ${missing.join(', ')}`);
    console.error(`받은 헤더: ${header.join(', ')}`);
    process.exit(1);
  }

  const records: SpecRecord[] = [];
  const errors: string[] = [];
  const seen = new Set<string>();

  rows.slice(1).forEach((cells, n) => {
    const line = n + 2;
    const get = (name: string) => (cells[idx(name)] ?? '').trim();
    const key = get('key');
    const std = get('std') as Standard;
    const family = get('family').toUpperCase() as Family;
    const no = get('no');
    const id_mm = parseFloat(get('id_mm'));
    const w_mm = parseFloat(get('w_mm'));
    const source = get('source');
    const verifiedRaw = get('verified').toLowerCase();
    const note = idx('note') >= 0 ? get('note') : '';

    if (!key) return void errors.push(`${line}행: key 비어 있음`);
    if (seen.has(key)) return void errors.push(`${line}행: key 중복 (${key})`);
    if (!STANDARDS.includes(std)) return void errors.push(`${line}행: std 값 오류 (${std}) — 허용: ${STANDARDS.join(' | ')}`);
    if (!FAMILIES.includes(family)) return void errors.push(`${line}행: family 값 오류 (${family})`);
    if (!Number.isFinite(id_mm) || id_mm < 0.5 || id_mm > 2000) return void errors.push(`${line}행: id_mm 범위 오류 (${get('id_mm')})`);
    if (!Number.isFinite(w_mm) || w_mm < 0.3 || w_mm > 20) return void errors.push(`${line}행: w_mm 범위 오류 (${get('w_mm')})`);
    if (!source) return void errors.push(`${line}행: source 비어 있음 — 출처 없는 데이터는 받지 않는다`);
    if (!['true', 'false', '1', '0'].includes(verifiedRaw)) return void errors.push(`${line}행: verified 는 true/false`);

    seen.add(key);
    records.push({
      key, std, family, no: no || key, id_mm, w_mm, source,
      verified: verifiedRaw === 'true' || verifiedRaw === '1',
      ...(note ? { note } : {}),
    });
  });

  if (errors.length) {
    console.error(`검증 실패 ${errors.length}건 — 아무것도 반영하지 않았습니다:\n` + errors.slice(0, 30).map(e => '  ' + e).join('\n'));
    if (errors.length > 30) console.error(`  … 외 ${errors.length - 30}건`);
    process.exit(1);
  }

  writeFileSync(outPath, JSON.stringify(records, null, 1) + '\n', 'utf8');
  const v = records.filter(r => r.verified).length;
  console.log(`임포트 완료: ${records.length}건 (verified ${v} / 참고치 ${records.length - v})`);
  console.log(`→ ${outPath}`);
  console.log('빌드/재시작 시 카탈로그에 병합됩니다 (같은 key는 임포트가 우선).');
}

main();
