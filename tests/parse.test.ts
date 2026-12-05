// 형번·숫자 해석 — 18개 언어 표기와 오인 함정(온도·압력·표준명·강재 기호).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findPartKey } from '../lib/catalog/search';
import { normalizeNumbers } from '../lib/numbers';
import { detDims, detQty } from '../lib/triage';

test('형번 표기', () => {
  const cases: [string, string | null][] = [
    ['P22 NBR 10개 견적', 'P22'], ['P22NBR', 'P22'], ['P11.2 NBR', 'P11.2'], ['P22A FKM', 'P22A'], ['Ｐ２２', 'P22'],
    ['G25 EPDM', 'G25'], ['V150', 'V150'], ['S18 재고', 'S18'],
    ['AS568-214', 'AS568-214'], ['AS568A 214', 'AS568-214'], ['BS214', 'AS568-214'], ['2-214', 'AS568-214'], ['Dash 214', 'AS568-214'],
    ['MS28775-214', 'AS568-214'], ['NAS1612-4', 'AS568-904'], ['MS28778-10', 'AS568-910'],
    ['ISO 3601-1 25x2.65', '25×2.65'], ['DIN 3771 20 x 1,8', '20×1.8'], ['40x3 NBR', '40×3.0'],
  ];
  for (const [q, want] of cases) assert.equal(findPartKey(q), want, q);
});

test('오인 함정 — 형번으로 읽지 않는다', () => {
  for (const q of ['150°C oil', '150 °C', '210 bar', '120 mm', 'ISO 3601', 'JIS B 2401', '2026-11-15', 'V2A steel', 'SUS304 S10C']) {
    assert.equal(findPartKey(q), null, q);
  }
  assert.equal(findPartKey('S45C 축에 들어가는 P22'), 'P22');
});

test('숫자 표기 정규화', () => {
  assert.equal(normalizeNumbers('25x2,5'), '25x2.5');
  assert.equal(normalizeNumbers('1.000 Stk.'), '1000 Stk.');
  assert.equal(normalizeNumbers('2,500 pzas'), '2500 pzas');
  assert.equal(normalizeNumbers('١٠٠ قطعة'), '100 قطعة');
  assert.equal(normalizeNumbers('ID 1.739 in'), 'ID 1.739 in'); // inch 소수는 그대로
  assert.equal(normalizeNumbers('P22 100 pcs'), 'P22 100 pcs'); // 형번 숫자와 수량을 합치지 않는다
  assert.equal(detQty('Angebot für 1.000 Stk. P22'), 1000);
  assert.equal(detQty('1 000 шт P22'), 1000);
  assert.deepEqual(detDims('내경 21,7 선경 2,4'), { id: 21.7, w: 2.4 });
  assert.deepEqual(detDims('내경 21.7 두께 2.4'), { id: 21.7, w: 2.4 }); // 2026-11-04: 답변 용어는 «두께»
  assert.deepEqual(detDims('0195-30'), { id: 19.5, w: 3 }); // BS 4518 호칭
});
