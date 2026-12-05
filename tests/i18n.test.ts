// 18개 언어 사전 — 키가 같고 비어 있지 않다. 함수형 문구는 문자열을 돌려준다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LANGS, T } from '../lib/i18n';
import { grooveDesign, oringWeight } from '../lib/calc';

test('모든 언어가 영어와 같은 키를 갖는다', () => {
  const keys = Object.keys(T.en).sort();
  for (const l of LANGS) assert.deepEqual(Object.keys(T[l]).sort(), keys, l);
});

test('문구가 비어 있지 않고 템플릿이 문자열을 만든다', () => {
  const g = grooveDesign(2.4, 'static_radial', 21.8);
  const w = oringWeight(21.8, 2.4, 'NBR', 100);
  for (const l of LANGS) {
    const t = T[l];
    for (const [k, v] of Object.entries(t)) {
      if (typeof v === 'string') assert.ok(v.trim(), `${l}.${k}`);
    }
    assert.match(t.specLine('P22', null), /P22/, l);
    assert.match(t.grooveAdvice('P22', g).tx, /P22/, l);
    assert.match(t.weightAdvice('P22', w).tx, /P22/, l);
    assert.equal(typeof t.failAdvice('a', 'b', 'c').tx, 'string', l);
    assert.ok(!/Demo|데모|デモ|演示|示範/.test(t.multiLine(3)), `${l}.multiLine에 데모 표기`);
  }
});

test('기술 계산 — 토러스 중량·홈 설계', () => {
  const w = oringWeight(21.8, 2.4, 'NBR', 1);
  assert.ok(w.each_g > 0.4 && w.each_g < 0.46, String(w.each_g)); // V = 2π²·12.1·1.2² ≈ 343.9 mm³ × 1.25
  const g = grooveDesign(3.53, 'face');
  assert.equal(g.squeeze_pct, 25);
  assert.equal(g.depth_mm, 2.65);
});
