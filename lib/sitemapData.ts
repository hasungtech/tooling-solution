// 사이트맵 — 1단계는 «핵심»(언어별 홈 4개 + 약관·사이트맵) 한 묶음. 시리즈별 제품 페이지가 생기면 묶음을 늘린다.
// lastmod는 «내용이 실제로 바뀐 날»만 쓴다. 홈 문구를 바꾸면 CORE_UPDATED를 그날로 고친다.
import { LANGS, type Lang } from './i18n';

export const CORE_UPDATED = '2026-12-05';

export interface SmEntry { loc: string; lastmod: string; priority: number; changefreq: 'weekly' | 'monthly' | 'yearly'; alt?: Record<string, string> }

export const SITEMAP_NAMES = ['core'];

export function sitemapEntries(name: string, site: string, hreflang: Record<string, string>, home: (l: Lang) => string): SmEntry[] | null {
  if (name !== 'core') return null;
  const homes = LANGS.map((l, i) => ({ loc: home(l), lastmod: CORE_UPDATED, changefreq: 'weekly' as const, priority: i === 0 ? 1 : 0.8, alt: hreflang }));
  const legal = ['/privacy', '/terms', '/site-map'].map(p => ({ loc: `${site}${p}`, lastmod: CORE_UPDATED, changefreq: 'yearly' as const, priority: 0.2 }));
  const guides = LANGS.map(l => ({ loc: `${site}${l === 'en' ? '' : `/${l}`}/guide`, lastmod: CORE_UPDATED, changefreq: 'monthly' as const, priority: 0.6 }));
  return [...homes, ...guides, ...legal];
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export function urlsetXml(entries: SmEntry[]): string {
  const body = entries.map(e => `<url><loc>${esc(e.loc)}</loc><lastmod>${e.lastmod}</lastmod><changefreq>${e.changefreq}</changefreq><priority>${e.priority}</priority>${
    e.alt ? Object.entries(e.alt).map(([h, u]) => `<xhtml:link rel="alternate" hreflang="${h}" href="${esc(u)}"/>`).join('') : ''}</url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${body}\n</urlset>\n`;
}

export function indexXml(site: string): string {
  const items = SITEMAP_NAMES.map(n => `<sitemap><loc>${site}/sitemaps/${n}.xml</loc><lastmod>${CORE_UPDATED}</lastmod></sitemap>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</sitemapindex>\n`;
}
