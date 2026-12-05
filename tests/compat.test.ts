// 재질×매체 호환표 — FAQ 문장이 데이터(MEDIA_GUIDE)와 어긋나지 않게 (2026-11-29)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MEDIA_GUIDE } from '../lib/catalog/materials';
import { hubT } from '../lib/hub';
import { LANGS } from '../lib/i18n';

const g = (m: string) => MEDIA_GUIDE.find(x => x.media === m)!;
test('FAQ 1의 사실 — EPDM: 스팀·브레이크액 권장, 광유·연료 금지 / NBR: 유압유 1순위, 스팀 금지', () => {
  assert.ok(g('steam').best.includes('EPDM') && g('brake_fluid').best.includes('EPDM'));
  assert.ok(g('mineral_oil').avoid.includes('EPDM') && g('fuel').avoid.includes('EPDM'));
  assert.equal(g('mineral_oil').best[0], 'NBR');
  assert.ok(g('steam').avoid.includes('NBR'));
});
test('호환표 문구 — 18개 언어, 가격·납기 숫자 없음, 한국어 «선경» 금지', () => {
  for (const l of LANGS) {
    const c = hubT(l).compat;
    for (const v of Object.values(c)) assert.ok(v.trim(), l);
    assert.ok(c.metaTitle.length <= 70, `${l} 제목 ${c.metaTitle.length}`);
    assert.ok(!/\d+\s*(?:USD|\$|€|원|円|days?|일)\b/.test(JSON.stringify(c)), l);
  }
  assert.ok(!JSON.stringify(hubT('ko').compat).includes('선경'));
});
