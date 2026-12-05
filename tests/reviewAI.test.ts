import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanReview, reviewText } from '../lib/reviewAI';

test('cleanReview — 빈 항목은 버리고 근거는 그대로 둔다', () => {
  const r = cleanReview({
    overview: '실리콘 오링 교체 문의',
    items: [{ name: '150 x 3', facts: ['230°C 스팀', '10개'], open: ['내경/외경 확인'] }, { name: '' }],
    checks: [{ topic: '치수', detail: '내경→외경으로 말이 바뀜', quote: '아 150은 외경이에요' }, { topic: 'x', detail: '' }],
    requests: 'not array',
  });
  assert.equal(r.items.length, 1);
  assert.equal(r.checks.length, 1);
  assert.equal(r.checks[0].quote, '아 150은 외경이에요');
  assert.deepEqual(r.requests, []);
});

test('reviewText — 항목을 줄이지 않고 근거까지 전부 싣는다', () => {
  const t = reviewText({ at: '', overview: 'o', items: [{ name: 'A', facts: ['f1', 'f2'], open: ['o1'] }], checks: [{ topic: 't', detail: 'd', quote: 'q' }], requests: [], unanswered: [], aiSaid: [], files: [] });
  for (const s of ['f1', 'f2', '☐ o1', '[t] d', '근거: "q"']) assert.ok(t.includes(s), s);
});
