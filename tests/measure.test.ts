// 오링 치수 재는 법 — 18개 언어 같은 구조, 계산 예는 카탈로그 값 (2026-11-29)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { byKey } from '../lib/catalog/search';
import { hubT } from '../lib/hub';
import { LANGS } from '../lib/i18n';

test('18개 언어 — 단계 5·주의 3, 제목 70자 이하, 가격·납기 숫자 없음, 한국어 «두께»', () => {
  for (const l of LANGS) {
    const m = hubT(l).measure;
    assert.equal(m.steps.length, 5, l);
    assert.equal(m.tips.length, 3, l);
    assert.ok(m.metaTitle.length <= 70, `${l} ${m.metaTitle.length}`);
    assert.ok(m.metaDesc.length <= 200, `${l} 설명 ${m.metaDesc.length}`);
    for (const k of ['{key}', '{id}', '{cs}', '{od}']) assert.ok(m.example.includes(k), `${l} ${k}`);
    assert.ok(m.a2.includes('{moq}'), l);
    assert.ok(!/\d+\s*(?:USD|\$|€|원|円|days?|일)\b/.test(JSON.stringify(m)), l);
  }
  const ko = JSON.stringify(hubT('ko').measure);
  assert.ok(ko.includes('두께') && !ko.includes('선경'));
});
test('계산 예 — AS568-214 외경 = 내경 + 2 × 두께', () => {
  const r = byKey('AS568-214')!;
  assert.equal(Math.round((r.id_mm + 2 * r.w_mm) * 100) / 100, 32.05);
});
