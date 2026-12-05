// 규격별 치수표 (/o-ring/chart/<std>) — 18개 언어 × 3개 규격, 제목 70자·설명 200자, 주소 왕복, 한국어 «두께»
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHART_T } from '../lib/chartI18n';
import { LANGS } from '../lib/i18n';
import { FACTS } from '../lib/facts';
import { fmt } from '../lib/hub';
import { CHART_STDS, chartPath, chartSlug, chartStdOf, specPageRecords, stdShortOf } from '../lib/specPage';

test('규격별 치수표 — 18개 언어 × 3개 규격 제목·설명 길이, 자리표시 다 채움', () => {
  for (const l of LANGS) for (const std of CHART_STDS) {
    const v = { std: stdShortOf(std, l), n: specPageRecords().filter(r => r.std === std).length.toLocaleString('en-US'), m: FACTS.materialCount, moq: FACTS.moq };
    const t = CHART_T[l];
    assert.ok(fmt(t.title, v).length <= 70, `${l} ${std} 제목 ${fmt(t.title, v).length}`);
    assert.ok(fmt(t.desc, v).length <= 200, `${l} ${std} 설명 ${fmt(t.desc, v).length}`);
    assert.doesNotMatch(fmt(JSON.stringify(t), v), /\{[a-z]+\}/, `${l} 빈 자리표시`);
  }
  assert.match(CHART_T.ko.colCs, /두께/);
});
test('규격별 치수표 주소 — slug 왕복, 영어는 접두 없음', () => {
  for (const std of CHART_STDS) assert.equal(chartStdOf(chartSlug(std)), std);
  assert.equal(chartPath('AS568'), '/o-ring/chart/as568');
  assert.equal(chartPath('JIS B2401', 'ja'), '/ja/o-ring/chart/jis');
});
