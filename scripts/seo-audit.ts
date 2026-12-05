// SEO·GEO 점검 — 배포된 사이트를 실제로 읽어 검색엔진·AI 검색이 보는 상태를 확인한다.
//
//   npm run seo -- https://tooling-solution.vercel.app              # 점검 보고서 (마크다운)
//   npm run seo -- https://tooling-solution.vercel.app --indexnow   # 점검 + IndexNow로 사이트맵 URL 통보 (Bing·Yandex·Naver 등)
//
// GitHub Actions(.github/workflows/eval.yml의 seo 작업)가 매주 실행하고, SEO/GEO 에이전트(.claude/skills/seo-geo)가 결과를 읽는다.
// 심각(❌) 항목이 있으면 종료 코드 1.

import { appendFileSync, writeFileSync } from 'node:fs';
import { INDEXNOW_KEY } from '../lib/seo';

const base = (process.argv[2] || '').replace(/\/$/, '');
if (!/^https?:\/\//.test(base)) {
  console.error('사용법: npm run seo -- <사이트 주소> [--indexnow]');
  process.exit(2);
}
const doIndexNow = process.argv.includes('--indexnow');

type Level = 'ok' | 'warn' | 'fail';
const findings: { level: Level; area: string; msg: string }[] = [];
const add = (level: Level, area: string, msg: string) => findings.push({ level, area, msg });

async function get(url: string): Promise<{ status: number; text: string; type: string }> {
  try {
    const r = await fetch(url.replace('https://tooling-solution.vercel.app', process.env.SEO_REWRITE || 'https://tooling-solution.vercel.app'), { redirect: 'follow', headers: { 'user-agent': 'OringSolution-SEO-Audit/1.0' } });
    return { status: r.status, text: await r.text(), type: r.headers.get('content-type') || '' };
  } catch (e) {
    return { status: 0, text: String(e), type: '' };
  }
}

const attr = (html: string, re: RegExp) => html.match(re)?.[1]?.trim() ?? '';

interface PageInfo {
  url: string;
  status: number;
  title: string;
  desc: string;
  canonical: string;
  lang: string;
  hreflangs: number;
  jsonLdTypes: string[];
  h1: boolean;
  ogImage: boolean;
  words: number;
}

function inspect(url: string, status: number, html: string): PageInfo {
  const types: string[] = [];
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)) {
    try {
      const j = JSON.parse(m[1]);
      const nodes = j['@graph'] ?? [j];
      for (const n of nodes) if (n['@type']) types.push(String(n['@type']));
    } catch {
      types.push('INVALID');
    }
  }
  const text = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ');
  return {
    url,
    status,
    title: attr(html, /<title[^>]*>([^<]*)<\/title>/),
    desc: attr(html, /<meta[^>]+name="description"[^>]+content="([^"]*)"/),
    canonical: attr(html, /<link[^>]+rel="canonical"[^>]+href="([^"]*)"/),
    lang: attr(html, /<html[^>]+lang="([^"]*)"/),
    hreflangs: (html.match(/<link[^>]+hreflang=/gi) || []).length,
    jsonLdTypes: types,
    h1: /<h1[\s>]/.test(html),
    ogImage: /property="og:image"/.test(html),
    words: text.split(/\s+/).filter(Boolean).length,
  };
}

async function main() {
  // robots.txt
  const robots = await get(`${base}/robots.txt`);
  if (robots.status !== 200) add('fail', 'robots', `robots.txt ${robots.status}`);
  else {
    if (!/sitemap:/i.test(robots.text)) add('warn', 'robots', 'robots.txt에 Sitemap 줄이 없음');
    if (/^disallow:\s*\/\s*$/im.test(robots.text)) add('fail', 'robots', '전체 수집 차단(Disallow: /)이 있음');
    for (const bot of ['GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended']) {
      if (new RegExp(`user-agent:\\s*${bot}[\\s\\S]*?disallow:\\s*/\\s*$`, 'im').test(robots.text)) add('fail', 'GEO', `${bot} 수집 차단됨`);
    }
    add('ok', 'robots', 'robots.txt 정상 (AI 크롤러 허용)');
  }

  // llms.txt · IndexNow 키
  const llms = await get(`${base}/llms.txt`);
  add(llms.status === 200 && llms.text.length > 500 ? 'ok' : 'fail', 'GEO', `/llms.txt ${llms.status} (${llms.text.length}자)`);
  const key = await get(`${base}/${INDEXNOW_KEY}.txt`);
  add(key.status === 200 && key.text.trim() === INDEXNOW_KEY ? 'ok' : 'fail', 'IndexNow', `키 파일 ${key.status}`);

  // sitemap
  // 사이트맵 목차(sitemapindex)면 묶음을 하나씩 읽는다 (2026-11-29: 핵심 + 언어별 규격 18개로 분리)
  const sm = await get(`${base}/sitemap.xml`);
  const locs = (t: string) => [...t.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  let urls: string[] = [];
  const parts: string[] = [];
  if (/<sitemapindex/.test(sm.text)) {
    for (const child of locs(sm.text)) {
      const c = await get(child);
      const u = locs(c.text);
      if (c.status !== 200 || !u.length) add('fail', 'sitemap', `${child} ${c.status}, URL ${u.length}개`);
      parts.push(`${child.split('/').pop()} ${u.length}`);
      urls.push(...u);
    }
  } else urls = locs(sm.text);
  if (sm.status !== 200 || !urls.length) add('fail', 'sitemap', `sitemap.xml ${sm.status}, URL ${urls.length}개`);
  else add('ok', 'sitemap', `sitemap.xml URL ${urls.length}개${parts.length ? ` (묶음 ${parts.length}개 — ${parts[0]}, …)` : ''}`);

  // 페이지 점검 (동시 6개)
  const pages: PageInfo[] = [];
  // 규격 페이지가 수만 개라 전부 읽지 않는다 — 규격 외 페이지는 전부, 규격 페이지는 고르게 표본(약 100개)만 점검
  const all = [...new Set(urls)];
  const specUrls = all.filter(u => /\/o-ring\/[^/]+$/.test(u));
  const stride = Math.max(1, Math.ceil(specUrls.length / 100));
  const sampled = specUrls.filter((_, i) => i % stride === 0);
  if (specUrls.length > sampled.length) add('ok', 'sitemap', `규격 페이지 ${specUrls.length}개 중 ${sampled.length}개 표본 점검`);
  const queue = [...all.filter(u => !specUrls.includes(u)), ...sampled];
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      while (queue.length) {
        const u = queue.shift()!;
        const r = await get(u);
        pages.push(inspect(u, r.status, r.type.includes('html') ? r.text : ''));
      }
    })
  );
  pages.sort((a, b) => a.url.localeCompare(b.url));
  const titles = new Map<string, number>();
  for (const p of pages) {
    if (p.status !== 200) { add('fail', '페이지', `${p.url} → HTTP ${p.status}`); continue; }
    titles.set(p.title, (titles.get(p.title) ?? 0) + 1);
    if (!p.title) add('fail', '메타', `${p.url} 제목 없음`);
    else if (p.title.length > 70) add('warn', '메타', `${p.url} 제목 ${p.title.length}자 (권장 ≤ 60~70)`);
    if (!p.desc) add('fail', '메타', `${p.url} 설명 없음`);
    else if (p.desc.length > 200) add('warn', '메타', `${p.url} 설명 ${p.desc.length}자 (권장 ≤ 160~200)`);
    if (!p.canonical) add('warn', '메타', `${p.url} canonical 없음`);
    if (!p.lang) add('warn', '언어', `${p.url} <html lang> 없음`);
    if (p.jsonLdTypes.includes('INVALID')) add('fail', '구조화', `${p.url} JSON-LD 파싱 실패`);
    if (!p.jsonLdTypes.length && !/\/(privacy|terms)$/.test(p.url)) add('warn', '구조화', `${p.url} JSON-LD 없음`);
    if (!p.h1) add('warn', '본문', `${p.url} <h1> 없음`);
  }
  for (const [t, n] of titles) if (n > 1 && t) add('warn', '메타', `같은 제목 ${n}개 페이지: "${t.slice(0, 60)}"`);

  // IndexNow 통보
  let indexNowMsg = '';
  if (doIndexNow && urls.length) {
    const host = new URL(base).host;
    // 한 번에 최대 10,000개 — 나눠서 보낸다
    const statuses: number[] = [];
    for (let i = 0; i < urls.length; i += 10000) {
      const r = await fetch('https://api.indexnow.org/indexnow', {
        method: 'POST',
        headers: { 'content-type': 'application/json; charset=utf-8' },
        body: JSON.stringify({ host, key: INDEXNOW_KEY, keyLocation: `${base}/${INDEXNOW_KEY}.txt`, urlList: urls.slice(i, i + 10000) }),
      }).catch(e => ({ status: 0, statusText: String(e) }) as Response);
      statuses.push(r.status);
    }
    indexNowMsg = `IndexNow 통보 ${urls.length}개 (${statuses.length}회) → HTTP ${statuses.join(', ')}`;
    add(statuses.every(c => c === 200 || c === 202) ? 'ok' : 'warn', 'IndexNow', indexNowMsg);
  }

  // 보고서
  const icon = { ok: '✅', warn: '⚠️', fail: '❌' } as const;
  const count = (l: Level) => findings.filter(f => f.level === l).length;
  const lines = [
    `# SEO·GEO 점검 — ${base}`,
    '',
    `${new Date().toISOString()} · 페이지 ${pages.length}개 · ✅ ${count('ok')} · ⚠️ ${count('warn')} · ❌ ${count('fail')}`,
    '',
    '## 항목',
    ...['fail', 'warn', 'ok'].flatMap(l => findings.filter(f => f.level === l).map(f => `- ${icon[f.level]} [${f.area}] ${f.msg}`)),
    '',
    '## 페이지',
    '| URL | 제목 길이 | 설명 길이 | hreflang | JSON-LD | 단어 수 |',
    '|---|---|---|---|---|---|',
    ...pages.map(p => `| ${p.url.replace(base, '') || '/'} | ${p.title.length} | ${p.desc.length} | ${p.hreflangs} | ${p.jsonLdTypes.join(', ') || '-'} | ${p.words} |`),
  ];
  const report = lines.join('\n');
  console.log(report);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, report + '\n');
  // 점수 계산용 요약 (lib/seoScore.ts — 같은 seo 작업의 서치콘솔 보고 단계가 읽는다)
  const content = pages.filter(p => !/\/(privacy|terms)$/.test(p.url) && p.status === 200);
  writeFileSync('.seo-audit.json', JSON.stringify({
    fail: count('fail'), warn: count('warn'),
    llmsOk: findings.some(f => f.area === 'GEO' && f.level === 'ok' && f.msg.startsWith('/llms.txt')),
    aiBotsOk: robots.status === 200 && !findings.some(f => f.area === 'GEO' && f.level === 'fail' && /수집 차단/.test(f.msg)),
    ldShare: content.length ? content.filter(p => p.jsonLdTypes.length && !p.jsonLdTypes.includes('INVALID')).length / content.length : 0,
  }));
  if (count('fail')) process.exit(1);
}

main();
