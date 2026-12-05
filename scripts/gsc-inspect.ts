// 핵심 페이지(사이트맵 core, 약 560쪽) 색인 전수 조회 — URL 검사 API, 동시 8개 (하루 한도 2,000건 안)
// 매일 색인 돕기(gsc-daily.ts)와 월·수·금 서치콘솔 보고(gsc-report.ts)가 같이 쓴다. 점수의 «색인» 항목 기준 (2026-11-29 대표 결정).
import { sitemapEntries } from '../lib/sitemapData';
import { specPageRecords, specPath } from '../lib/specPage';
import { LANGS, type Lang } from '../lib/i18n';
import { HREFLANG_MAP, SITE_URL, urlFor } from '../app/site';

export interface Inspected { url: string; verdict: string; state: string; crawl: string }

export const coreUrls = () => (sitemapEntries('core', SITE_URL, HREFLANG_MAP, (l: Lang) => urlFor(l)) ?? []).map(e => e.loc);

export const inspectCore = (token: string) => inspectUrls(token, coreUrls());

/** 규격 페이지 표본 — 언어마다 2쪽, 날짜로 돌려 가며 고른다(같은 날은 같은 표본). 규격 1만9천 쪽이 구글에 어떻게 보이는지 (2026-12-02) */
export function specSample(date: string, perLang = 2): string[] {
  const recs = specPageRecords();
  let h = 0;
  for (const c of date) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return LANGS.flatMap((l, li) => Array.from({ length: perLang }, (_, k) => {
    const i = (h + li * 7919 + k * 104729) % recs.length;
    return `${SITE_URL}${specPath(recs[i], l)}`;
  }));
}

export async function inspectUrls(token: string, urls: string[]): Promise<{ res: Inspected[]; quota: boolean }> {
  const site = `${SITE_URL}/`;
  const res: Inspected[] = [];
  const queue = [...urls];
  let quota = false;
  async function worker() {
    for (let u = queue.shift(); u; u = queue.shift()) {
      if (quota) return;
      const r = await fetch('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', {
        method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify({ inspectionUrl: u, siteUrl: site, languageCode: 'ko' }),
      }).catch(() => null);
      if (r?.status === 429) { quota = true; return; }
      const j = r?.ok ? await r.json() as { inspectionResult?: { indexStatusResult?: { verdict?: string; coverageState?: string; lastCrawlTime?: string } } } : null;
      const s = j?.inspectionResult?.indexStatusResult;
      res.push({ url: u, verdict: s?.verdict ?? 'ERROR', state: s?.coverageState ?? `조회 실패 ${r?.status ?? ''}`, crawl: s?.lastCrawlTime?.slice(0, 10) ?? '-' });
    }
  }
  await Promise.all(Array.from({ length: 8 }, worker));
  return { res, quota };
}

/** 페이지 종류별 표 — 어떤 종류가 «구글이 모름»(발견 문제)이고 어떤 종류가 «읽었지만 색인 안 함»(품질·중복 판단)인지 */
export function kindTable(res: Inspected[]): string[] {
  const kind = (u: string) => {
    const p = u.replace(SITE_URL, '').split('/').filter(Boolean);
    if (p[0] && (LANGS as readonly string[]).includes(p[0])) p.shift();
    if (!p.length) return '홈';
    if (p[0] === 'o-ring') return '규격표';
    if (p[0] === 'materials') return p[1] ? '재질별' : '재질 목록';
    if (p[0] === 'guides') return p[1] === 'media' ? '매체별' : p[1] === 'vs' ? '재질 비교' : p[1] ? `가이드:${p[1]}` : '가이드 목록';
    if (p[0] === 'tools') return `도구:${p[1]}`;
    return p[0];
  };
  const short = (st: string) => /색인이 생성되었/.test(st) ? 'ok' : /알려지지 않은/.test(st) ? 'unknown' : /크롤링됨/.test(st) ? 'crawled' : 'other';
  const out = ['\n### 종류별 (색인 · 읽었지만 미색인 · 구글이 모름)', '| 종류 | 색인 | 미색인 | 모름 |\n| --- | ---: | ---: | ---: |'];
  for (const k of [...new Set(res.map(r => kind(r.url)))]) {
    const rs = res.filter(r => kind(r.url) === k);
    const c = (x: string) => rs.filter(r => short(r.state) === x).length;
    out.push(`| ${k} | ${c('ok')}/${rs.length} | ${c('crawled')} | ${c('unknown')} |`);
  }
  return out;
}
