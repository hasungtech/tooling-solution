// PI 자동 무게 — 규격·재질을 읽으면 계산값, 못 읽으면 비운다 (짐작 금지)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { itemWeight, quoteWeight, kg } from '../lib/piWeight';
import { oringWeight } from '../lib/calc';

test('형번 + 재질 → 카탈로그 치수로 순중량', () => {
  const w = itemWeight('O-ring AS568-214, FKM', 1000)!;
  const ref = oringWeight(24.99, 3.53, 'FKM', 1);
  assert.equal(w.each_g, ref.each_g);
  assert.equal(w.total_kg, (ref.each_g * 1000) / 1000);
});

test('형번이 없으면 치수로, 재질이 없으면 비움', () => {
  assert.ok(itemWeight('Custom O-ring 41.5 x 2.8 mm EPDM', 50));
  assert.equal(itemWeight('O-ring AS568-214', 100), null, '재질을 모르면 비중을 짐작하지 않는다');
  assert.equal(itemWeight('Tooling charge', 1), null);
});

test('견적 합계와 못 구한 품목 수', () => {
  const r = quoteWeight([{ desc: 'AS568-010 NBR', qty: 500 }, { desc: 'JIS P22 FKM', qty: 1000 }, { desc: 'Freight', qty: 1 }]);
  assert.equal(r.unknown, 0, '운임 줄은 «무게 미확인»으로 세지 않는다');
  assert.ok(r.total_kg > 0);
  assert.equal(kg(0.1234), '0.123');
  assert.equal(kg(12.345), '12.35');
});
