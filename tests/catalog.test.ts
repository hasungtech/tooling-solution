// 카탈로그 무결성 — 표준 원표의 앵커 값·수록 범위·중복·단조 증가.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG, COUNT_BY_STD } from '../lib/catalog/data';
import { byKey } from '../lib/catalog/search';

const dims = (key: string) => {
  const r = byKey(key);
  assert.ok(r, `${key} 없음`);
  return [r.id_mm, r.w_mm];
};

test('key는 중복이 없다', () => {
  assert.equal(new Set(CATALOG.map(r => r.key)).size, CATALOG.length);
});

test('표준별 수록 수', () => {
  assert.equal(COUNT_BY_STD.AS568, 369); // 001~475 349종 + 9xx 20종
  assert.equal(COUNT_BY_STD['JIS B2401'], 194); // P 122 · G 46 · V 26
  assert.equal(COUNT_BY_STD['S series'], 66);
  assert.ok(COUNT_BY_STD['ISO 3601'] > 350);
});

test('AS568 앵커 — inch 정의값의 mm 환산(반올림)', () => {
  assert.deepEqual(dims('AS568-001'), [0.74, 1.02]);
  assert.deepEqual(dims('AS568-010'), [6.07, 1.78]);
  assert.deepEqual(dims('AS568-112'), [12.37, 2.62]);
  assert.deepEqual(dims('AS568-214'), [24.99, 3.53]);
  assert.deepEqual(dims('AS568-325'), [37.47, 5.33]);
  assert.deepEqual(dims('AS568-361'), [151.77, 5.33]); // 5.975″ — 부동소수 반올림 함정
  assert.deepEqual(dims('AS568-425'), [113.67, 6.99]);
  assert.deepEqual(dims('AS568-475'), [658.88, 6.99]);
  assert.deepEqual(dims('AS568-904'), [8.92, 1.83]);
});

test('JIS B 2401 · S 계열 · ISO 3601-1 앵커', () => {
  assert.deepEqual(dims('P22'), [21.8, 2.4]);
  assert.deepEqual(dims('P22A'), [21.7, 3.5]);
  assert.deepEqual(dims('P11.2'), [11, 2.4]);
  assert.deepEqual(dims('P150A'), [149.5, 8.4]);
  assert.deepEqual(dims('G25'), [24.4, 3.1]);
  assert.deepEqual(dims('G150'), [149.3, 5.7]);
  assert.deepEqual(dims('V1055'), [1044, 10]);
  assert.deepEqual(dims('S18'), [17.5, 1.5]);
  assert.deepEqual(dims('25×2.65'), [25, 2.65]);
  assert.deepEqual(dims('670×7.0'), [670, 7]);
});

test('같은 계열·같은 단면 안에서 내경은 커지기만 한다', () => {
  for (const fam of ['AS', 'P', 'G', 'V', 'S']) {
    const rows = CATALOG.filter(r => r.family === fam && !(fam === 'AS' && +r.no >= 900));
    for (let i = 1; i < rows.length; i++) {
      if (rows[i].w_mm === rows[i - 1].w_mm) assert.ok(rows[i].id_mm > rows[i - 1].id_mm, `${rows[i - 1].key} → ${rows[i].key}`);
    }
  }
});

test('모든 레코드에 출처가 있고 치수가 양수다', () => {
  for (const r of CATALOG) {
    assert.ok(r.source, r.key);
    assert.ok(r.id_mm > 0 && r.w_mm > 0, r.key);
  }
});
