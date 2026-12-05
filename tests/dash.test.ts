// AS568 대시 번호 계열 — 카탈로그 사실과 문구 (2026-11-29)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../lib/catalog/data';
import { DASH_T } from '../lib/dashI18n';
import { LANGS } from '../lib/i18n';

test('계열별 대표 두께 — -1xx 2.62 · -2xx 3.53 · -3xx 5.33 · -4xx 6.99, -001~-003은 더 얇음', () => {
  const ws = (d: string) => new Set(CATALOG.filter(r => r.std === 'AS568' && new RegExp(`^AS568-${d}\\d\\d$`).test(r.key)).map(r => r.w_mm));
  assert.deepEqual([...ws('1')], [2.62]); assert.deepEqual([...ws('2')], [3.53]); assert.deepEqual([...ws('3')], [5.33]); assert.deepEqual([...ws('4')], [6.99]);
  for (const k of ['AS568-001', 'AS568-002', 'AS568-003']) assert.ok(CATALOG.find(r => r.key === k)!.w_mm < 1.78, k);
});
test('18개 언어 같은 키, 한국어 «두께»', () => {
  const keys = Object.keys(DASH_T.en).sort();
  for (const l of LANGS) { assert.deepEqual(Object.keys(DASH_T[l]).sort(), keys, l); for (const v of Object.values(DASH_T[l])) assert.ok(v.trim(), l); }
  assert.ok(DASH_T.ko.colCs === '두께');
});
