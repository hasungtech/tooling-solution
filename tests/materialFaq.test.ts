// 재질별 페이지 FAQ — 18개 언어 × 재질 8종, 자리표시 다 채움, 답은 데이터(온도·권장·금지 매체)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAT_FAQ_T } from '../lib/materialFaqI18n';
import { LANGS } from '../lib/i18n';
import { fmt, hubT } from '../lib/hub';
import { MEDIA_GUIDE } from '../lib/catalog/materials';

test('재질 FAQ — 모든 언어·재질에서 자리표시가 남지 않고, 금지 매체가 있으면 답에 나온다', () => {
  for (const l of LANGS) {
    const F = MAT_FAQ_T[l], t = hubT(l);
    for (const code of Object.keys(t.materials.items)) {
      const good = MEDIA_GUIDE.filter(g => (g.best as readonly string[]).includes(code)).map(g => t.mediaPage.names[g.media as keyof typeof t.mediaPage.names]);
      const bad = MEDIA_GUIDE.filter(g => (g.avoid as readonly string[]).includes(code)).map(g => t.mediaPage.names[g.media as keyof typeof t.mediaPage.names]);
      const v = { code, temp: t.materials.items[code as keyof typeof t.materials.items].temp, good: good.join(', '), bad: bad.join(', '), moq: 1, count: '1,087' };
      const all = [F.q1, F.a1, F.q2, good.length ? F.a2 : F.a2none, F.q3, bad.length ? F.a3 : F.a3none, F.q4, F.a4].map(x => fmt(x, v)).join('\n');
      assert.doesNotMatch(all, /\{[a-z]+\}/, `${l} ${code}`);
      if (bad.length) assert.ok(all.includes(bad[0]), `${l} ${code} 금지 매체`);
    }
  }
});
