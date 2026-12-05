// PI 자동 채우기 — 2026-11-29 대표 결정: 고객 문의서 → 견적 칸, 단가만 담당자가 넣는다
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readTicketLines } from '../lib/inquiryServer';
import { prefillRows } from '../lib/piPrefill';
import { itemWeight } from '../lib/piWeight';

test('문의서 줄 → 영문 품목 설명·수량, 비어 있는 값은 «고객에게 확인»', () => {
  const lines = readTicketLines([
    { key: 'AS568-214', label: 'x', mat: 'FKM', qty: 500, status: 'quote', on: true },
    { key: 'P22', label: 'P22', mat: null, qty: null, status: 'quote', on: true },
    { label: '41.5 × 2.8', idmm: 41.5, wmm: 2.8, mat: 'NBR', qty: 50, status: 'check', on: true },
    { key: 'AS568-117', label: 'AS568-117', mat: 'HNBR', qty: null, status: 'question', on: false },
  ]);
  const rows = prefillRows(lines);
  assert.equal(rows.length, 3, '질문만 줄은 견적에서 뺀다');
  assert.match(rows[0].desc, /^O-ring AS568-214, FKM, ID [\d.]+ x CS 3\.53 mm$/);
  assert.equal(rows[0].qty, 500);
  assert.deepEqual(rows[0].todo, []);
  assert.match(rows[1].desc, /material TBC/);
  assert.equal(rows[1].qty, null);
  assert.equal(rows[1].todo.length, 2);
  assert.match(rows[2].desc, /ID 41\.5 x CS 2\.8 mm, non-standard size/);
  assert.ok(rows[2].todo.some(t => /엔지니어/.test(t)));
  // 자동 설명에서 PI 순중량이 바로 계산된다 — 재질 미정이면 비운다
  assert.ok(itemWeight(rows[0].desc, 500)!.total_kg > 0);
  assert.ok(itemWeight(rows[2].desc, 50)!.total_kg > 0);
  assert.equal(itemWeight(rows[1].desc, 100), null);
});
