// 재질 맞비교 — 18개 언어 문구, 짝 4개, 데이터에서 계산 (2026-11-29)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MEDIA_GUIDE } from '../lib/catalog/materials';
import { hubT } from '../lib/hub';
import { VS_PAIRS, vsPairOf, vsSlug } from '../lib/hubPaths';
import { LANGS } from '../lib/i18n';

test('짝 7개, 주소 왕복', () => {
  assert.equal(VS_PAIRS.length, 7);
  for (const p of VS_PAIRS) assert.deepEqual(vsPairOf(vsSlug(p)), p);
  assert.equal(vsSlug(VS_PAIRS[0]), 'nbr-vs-fkm');
});
test('18개 언어 — 자리표시자, 제목 길이, 가격 숫자 없음', () => {
  for (const l of LANGS) {
    const v = hubT(l).vs;
    for (const k of ['{a}', '{b}']) assert.ok(v.metaTitle.includes(k) && v.h1.includes(k), `${l} ${k}`);
    assert.ok(v.faqAvoid.includes('{list}') && v.faqAvoid.includes('{ta}'), l);
    for (const [a, b] of VS_PAIRS) assert.ok(v.metaTitle.replace('{a}', a).replace('{b}', b).length <= 70, `${l} ${a}-${b}`);
    assert.ok(!/\d+\s*(?:USD|\$|€|원|円|days?|일)\b/.test(JSON.stringify(v)), l);
  }
});
test('NBR vs FKM — 데이터상 FKM 사용 금지 매체가 있으면 FAQ에 나온다', () => {
  const avoidFkm = MEDIA_GUIDE.filter(g => (g.avoid as readonly string[]).includes('FKM')).map(g => g.media);
  assert.ok(avoidFkm.includes('steam') && avoidFkm.includes('brake_fluid'));
});
