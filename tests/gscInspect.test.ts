// 색인 종류별 표 — 언어 접두를 빼고 종류로 묶는다 (2026-11-30)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kindTable } from '../scripts/gsc-inspect';

test('종류별로 색인·미색인·모름을 센다', () => {
  const S = 'https://www.oringsolution.ai';
  const rows = kindTable([
    { url: `${S}/`, verdict: 'PASS', state: '제출되고 색인이 생성되었습니다.', crawl: '-' },
    { url: `${S}/de/guides/media/steam`, verdict: 'NEUTRAL', state: '크롤링됨 - 현재 색인이 생성되지 않음', crawl: '-' },
    { url: `${S}/guides/media/fuel`, verdict: 'NEUTRAL', state: 'Google에는 아직 알려지지 않은 URL입니다.', crawl: '-' },
    { url: `${S}/ja/guides/vs/nbr-vs-fkm`, verdict: 'NEUTRAL', state: 'Google에는 아직 알려지지 않은 URL입니다.', crawl: '-' },
  ]);
  assert.ok(rows.includes('| 홈 | 1/1 | 0 | 0 |'));
  assert.ok(rows.includes('| 매체별 | 0/2 | 1 | 1 |'));
  assert.ok(rows.includes('| 재질 비교 | 0/1 | 0 | 1 |'));
});
test('규격 표본 — 언어마다 2쪽, 같은 날은 같은 표본, 날이 바뀌면 다른 표본', async () => {
  const { specSample } = await import('../scripts/gsc-inspect');
  const a = specSample('2026-12-02'), b = specSample('2026-12-02'), c = specSample('2026-12-03');
  assert.equal(a.length, 36);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
  assert.equal(new Set(a).size, 36);
  assert.ok(a.every(u => /\/o-ring\/[a-z0-9.-]+$/.test(u)));
});
