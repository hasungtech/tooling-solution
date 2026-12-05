// 사이트맵 묶음 — 핵심 + 언어별 규격, 빠진 페이지·겹친 페이지 없음, lastmod는 고정 날짜 (2026-11-29 색인 개선)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SITEMAP_NAMES, indexXml, sitemapEntries, urlsetXml } from '../lib/sitemapData';
import { LANGS } from '../lib/i18n';
import { specPageRecords } from '../lib/specPage';

const S = 'https://www.oringsolution.ai';
const all = SITEMAP_NAMES.flatMap(n => sitemapEntries(n, S, { en: S }, l => (l === 'en' ? S : `${S}/${l}`))!);

test('묶음 19개, 전체 URL = 핵심 + 18개 언어 × 규격, 중복 없음', () => {
  assert.equal(SITEMAP_NAMES.length, 1 + LANGS.length);
  const specs = all.filter(e => /\/o-ring\/[^/]+$/.test(e.loc));
  assert.equal(specs.length, LANGS.length * specPageRecords().length);
  assert.equal(new Set(all.map(e => e.loc)).size, all.length);
  assert.ok(all.some(e => e.loc === `${S}/guides/compatibility`) && all.some(e => e.loc === `${S}/de/o-ring`));
  assert.ok(sitemapEntries('specs-xx', S, {}, () => S) === null);
});

test('lastmod는 날짜 문자열(빌드 시각 아님), XML은 묶음 목록', () => {
  for (const e of all) assert.match(e.lastmod, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal((indexXml(S).match(/<sitemap>/g) ?? []).length, SITEMAP_NAMES.length);
  assert.ok(urlsetXml(all.slice(0, 2)).includes('xhtml:link'));
});
