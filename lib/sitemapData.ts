// 사이트맵 묶음 (2026-11-29 색인 개선) — 한 파일 2만 쪽 → «핵심»(홈·가이드·도구·규격표) + «언어별 규격 페이지» 18개로 나눈다.
// 검색엔진이 핵심 페이지를 먼저 읽고, 서치콘솔에서 묶음마다 색인 수를 따로 볼 수 있다.
//
// lastmod는 «내용이 실제로 바뀐 날»만 쓴다 — 배포할 때마다 전부 «방금 바뀜»이라고 하면 검색엔진이 날짜를 무시한다.
// 가이드·홈 문구를 바꾸면 CORE_UPDATED를, 규격 페이지 틀·문구를 바꾸면 SPECS_UPDATED를 그날로 고친다.
import { MATERIALS } from './catalog/materials';
import { HUB_KINDS, MEDIA_SLUG, VS_PAIRS, hubPath, mediaPath, vsSlug, type MediaKey } from './hubPaths';
import { DEFAULT_LANG, LANGS, type Lang } from './i18n';
import { CHART_STDS, chartPath, sizesPath, specPageRecords, specPath } from './specPage';

export const CORE_UPDATED = '2026-12-04';
export const SPECS_UPDATED = '2026-12-03';

export interface SmEntry { loc: string; lastmod: string; priority: number; changefreq: 'weekly' | 'monthly' | 'yearly'; alt?: Record<string, string> }

export const SITEMAP_NAMES = ['core', ...LANGS.map(l => `specs-${l}`)];

export function sitemapEntries(name: string, site: string, hreflang: Record<string, string>, home: (l: Lang) => string): SmEntry[] | null {
  // 언어 코드(hreflang) — 홈 주소로 거꾸로 찾는다 (app/site HREFLANG_MAP과 같은 값)
  const code = Object.fromEntries(LANGS.map(l => [l, Object.keys(hreflang).find(k => hreflang[k] === home(l)) ?? l])) as Record<Lang, string>;
  // 모든 페이지에 18개 언어 짝 + x-default (2026-12-02: 구글이 아는 한 언어 주소에서 나머지 17개를 바로 찾게)
  const altOf = (path: (l: Lang) => string): Record<string, string> => ({
    ...Object.fromEntries(LANGS.map(l => [code[l], `${site}${path(l)}`])),
    'x-default': `${site}${path(DEFAULT_LANG)}`,
  });
  if (name === 'core') {
    const homes = LANGS.map(l => ({ loc: home(l), lastmod: CORE_UPDATED, changefreq: 'weekly' as const, priority: l === DEFAULT_LANG ? 1 : 0.8, alt: hreflang }));
    const builders: ((l: Lang) => string)[] = [
      l => sizesPath(l),
      ...CHART_STDS.map(std => (l: Lang) => chartPath(std, l)),
      ...HUB_KINDS.map(k => (l: Lang) => hubPath(l, k)),
      ...MATERIALS.map(m => (l: Lang) => hubPath(l, 'materials', m.code)),
      ...(Object.keys(MEDIA_SLUG) as MediaKey[]).map(k => (l: Lang) => mediaPath(l, k)),
      ...VS_PAIRS.map(p => (l: Lang) => hubPath(l, 'vs', vsSlug(p))),
    ];
    const hubs = LANGS.flatMap(l => builders.map(b => ({ loc: `${site}${b(l)}`, lastmod: CORE_UPDATED, changefreq: 'monthly' as const, priority: 0.7, alt: altOf(b) })));
    const legal = ['/privacy', '/terms', '/site-map'].map(p => ({ loc: `${site}${p}`, lastmod: '2026-11-04', changefreq: 'yearly' as const, priority: 0.2 }));
    return [...homes, ...hubs, ...legal];
  }
  const m = name.match(/^specs-(.+)$/);
  const lang = m && (LANGS as readonly string[]).includes(m[1]) ? (m[1] as Lang) : null;
  if (!lang) return null;
  return specPageRecords().map(r => ({ loc: `${site}${specPath(r, lang)}`, lastmod: SPECS_UPDATED, changefreq: 'monthly' as const, priority: lang === DEFAULT_LANG ? 0.6 : 0.4, alt: altOf(l => specPath(r, l)) }));
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export function urlsetXml(entries: SmEntry[]): string {
  const body = entries.map(e => `<url><loc>${esc(e.loc)}</loc><lastmod>${e.lastmod}</lastmod><changefreq>${e.changefreq}</changefreq><priority>${e.priority}</priority>${
    e.alt ? Object.entries(e.alt).map(([h, u]) => `<xhtml:link rel="alternate" hreflang="${h}" href="${esc(u)}"/>`).join('') : ''}</url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${body}\n</urlset>\n`;
}

export function indexXml(site: string): string {
  const items = SITEMAP_NAMES.map(n => `<sitemap><loc>${site}/sitemaps/${n}.xml</loc><lastmod>${n === 'core' ? CORE_UPDATED : SPECS_UPDATED}</lastmod></sitemap>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</sitemapindex>\n`;
}
