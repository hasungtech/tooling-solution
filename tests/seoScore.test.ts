// SEO·GEO 점수 — 같은 입력이면 같은 점수, 측정 안 된 항목은 0점으로 드러낸다 (2026-11-29 대표 지시)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seoScore } from '../lib/seoScore';

test('2026-11-29 기준점 — 핵심 560쪽 중 78쪽 색인이면 42점 (표본 3/10 기준일 때 46점)', () => {
  const base = { audit: { fail: 0, warn: 0, llmsOk: true, aiBotsOk: true, ldShare: 1 }, geo: { date: '2026-11-29', checked: 10, cited: 0 } };
  assert.equal(seoScore({ ...base, gsc: { impressions: 3559, clicks: 87, position: 19.5, indexed: 3, sample: 10 } }).total, 46);
  const s = seoScore({ ...base, gsc: { impressions: 3559, clicks: 87, position: 19.5, indexed: 78, sample: 560 } });
  assert.equal(s.total, 42);
  assert.equal(s.parts.reduce((a, p) => a + p.max, 0), 100);
});
test('목표 달성이면 100점, 점검 ❌는 감점, 측정 없음은 표시', () => {
  assert.equal(seoScore({ audit: { fail: 0, warn: 0, llmsOk: true, aiBotsOk: true, ldShare: 1 }, gsc: { impressions: 40000, clicks: 2000, position: 3, indexed: 10, sample: 10 }, geo: { date: 'x', checked: 10, cited: 10 } }).total, 100);
  assert.equal(seoScore({ audit: { fail: 2, warn: 3, llmsOk: true, aiBotsOk: true, ldShare: 1 } }).parts[0].got, 2);
  assert.deepEqual(seoScore({}).missing, ['실서비스 점검', '서치콘솔', 'AI 검색 인용 측정']);
});
test('조회 한도로 핵심 검사가 끊기면 일부 결과(2/18) 대신 직전 기록의 색인 점수를 쓴다', () => {
  const base = { audit: { fail: 0, warn: 0, llmsOk: true, aiBotsOk: true, ldShare: 1 }, geo: { date: '2026-11-29', checked: 10, cited: 0 } };
  const g = { impressions: 3564, clicks: 87, position: 19.6, indexed: 2, sample: 18 };
  const s = seoScore({ ...base, gsc: { ...g, carry: { got: 2.96, date: '2026-11-30' } } });
  const idx = s.parts.find(p => p.key === 'index')!;
  assert.equal(idx.got, 3); // 소수 첫째 자리로 반올림
  assert.match(idx.note, /조회 한도.*2026-11-30 기록 유지/);
  assert.equal(s.total, 41);
});
