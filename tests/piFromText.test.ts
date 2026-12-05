import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanPiJson, numberInText } from '../lib/piFromText';

test('numberInText — 쉼표·소수 표기를 같은 수로 본다', () => {
  assert.equal(numberInText(1000, '수량 1,000개'), true);
  assert.equal(numberInText(1.5, 'USD 1.50 each'), true);
  assert.equal(numberInText(2.3, 'USD 1.50 each'), false);
});

test('cleanPiJson — 글에 없는 수량·단가는 비우고 확인할 것에 적는다', () => {
  const src = 'AS568-259 FKM 100개 개당 1.85불 / AS568-152 NBR 200개 / buyer john@abc.com';
  const r = cleanPiJson({
    buyer: { company: 'ABC', email: 'john@abc.com', country: 'us' },
    items: [
      { desc: 'O-ring AS568-259, FKM', qty: 100, price: 1.85 },
      { desc: 'O-ring AS568-152, NBR', qty: 200, price: 0.42 }, // 0.42는 글에 없음 → 지어낸 값
    ],
  }, src, 8);
  assert.equal(r.items[0].price, 1.85);
  assert.equal(r.items[1].price, 0);
  assert.ok(r.warnings.some(w => w.includes('2번 품목 단가')));
  assert.equal(r.buyer.country, 'US');
  assert.equal(r.buyer.email, 'john@abc.com');
});

test('cleanPiJson — 글에 없는 이메일은 버리고 품목 수를 제한한다', () => {
  const items = Array.from({ length: 10 }, (_, i) => ({ desc: `item ${i}`, qty: 1, price: null }));
  const r = cleanPiJson({ buyer: { email: 'fake@x.com' }, items }, 'item 1 qty 1', 8);
  assert.equal(r.buyer.email, '');
  assert.equal(r.items.length, 8);
  assert.ok(r.warnings.some(w => w.includes('앞 8줄')));
});
