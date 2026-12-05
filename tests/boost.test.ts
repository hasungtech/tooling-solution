// 시장별 보강(lib/hub/boost.ts) — 제목 길이·가격/납기 숫자 금지·홈 설계 숫자는 계산값
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boostOf } from '../lib/hub/boost';
import { grooveDesign } from '../lib/calc';

const ids: [Parameters<typeof boostOf>[0], string, string?][] = [
  ['de', 'groove'], ['de', 'media', 'high-temperature'], ['de', 'media', 'brake-fluid'],
  ['fr', 'materials', 'FKM'], ['fr', 'materials', 'ffkm'], ['it', 'materials'], ['it', 'materials', 'fkm'], ['it', 'failure'],
];

test('보강 페이지가 모두 연결되고, 브랜드를 뺀 제목은 70자 이하', () => {
  for (const [l, k, c] of ids) {
    const b = boostOf(l, k, c);
    assert.ok(b, `${l} ${k} ${c}`);
    if (b.title) assert.ok(b.title.replace(/\s*\|\s*O-Ring Solution$/, '').length <= 70, b.title);
  }
});

test('가격·납기 숫자 없음, 독일어 홈 설계 예시는 계산값 그대로', () => {
  const b = boostOf('de', 'groove')!;
  const text = JSON.stringify(b);
  assert.ok(!/(€|\$|USD|EUR)\s*\d|\d+\s*(Tage|Wochen|days)/.test(text));
  const g = grooveDesign(3.53, 'static_radial');
  assert.match(text, new RegExp(g.depth_mm.toFixed(2).replace('.', ',')));
  assert.ok(b.faq && b.faq.length >= 3);
});

test('홈 설계 가이드 보강 — 18개 언어 모두, 제목 70자 이하, 계산값 포함', async () => {
  const { LANGS } = await import('../lib/i18n');
  const g = grooveDesign(3.53, 'static_radial');
  for (const l of LANGS) {
    const b = boostOf(l, 'groove');
    assert.ok(b?.sections?.length && b.faq?.length, l);
    if (b.title) assert.ok(b.title.length <= 70, `${l} ${b.title.length}`);
    const text = JSON.stringify(b);
    assert.ok(text.includes(g.depth_mm.toFixed(2)) || text.includes(g.depth_mm.toFixed(2).replace('.', ',')), `${l} 깊이 계산값`);
    assert.ok(!/\{\w+\}/.test(text), `${l} 채워지지 않은 자리표시자`);
  }
});
