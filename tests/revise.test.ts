// 고객 답장으로 견적 고치기 — 숫자는 답장·원래 견적에 있는 것만 (2026-11-29)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyRevision } from '../lib/reviseFromReply';

const old = [
  { desc: 'O-ring AS568-214, FKM, ID 24.99 x CS 3.53 mm', qty: 500, price: 700 },
  { desc: 'O-ring JIS P22, NBR, ID 21.8 x CS 2.4 mm', qty: 1000, price: 280 },
  { desc: 'O-ring 41.5 × 2.8, FKM, ID 41.5 x CS 2.8 mm, non-standard size', qty: 50, price: 1500 },
];
const reply = 'Please change P22 to 2000 pcs, drop item 3, and add AS568-117 EPDM 200 pcs.';

test('유지·수량 변경·삭제·추가 — 단가는 이어받고 새 품목은 비움', () => {
  const r = applyRevision(old, [
    { from: 1, desc: old[0].desc, qty: 500 },
    { from: 2, desc: old[1].desc, qty: 2000 },
    { from: null, desc: 'O-ring AS568-117, EPDM', qty: 200 },
  ], reply);
  assert.deepEqual(r.items.map(i => [i.qty, i.price]), [[500, 700], [2000, 280], [200, 0]]);
  assert.match(r.items[2].desc, /^O-ring AS568-117, EPDM, ID 20\.29 x CS 2\.62 mm$/, '치수는 카탈로그에서');
  assert.ok(r.warnings.some(w => /단가/.test(w)));
});

test('답장에 없는 수량은 쓰지 않는다', () => {
  const r = applyRevision(old, [{ from: 1, desc: old[0].desc, qty: 777 }, { from: null, desc: 'O-ring AS568-010, NBR', qty: 300 }], reply);
  assert.equal(r.items[0].qty, 500, '원래 수량 유지');
  assert.equal(r.items.length, 1, '수량을 모르는 새 품목은 빼고 알린다');
  assert.equal(r.warnings.length, 2);
});
