// 사이트맵 묶음 — /sitemaps/core.xml · /sitemaps/specs-<lang>.xml (lib/sitemapData.ts)
import { SITEMAP_NAMES, sitemapEntries, urlsetXml } from '@/lib/sitemapData';
import { HREFLANG_MAP, SITE_URL, urlFor } from '../../site';

export const dynamic = 'force-static';
export const dynamicParams = false;
export function generateStaticParams() {
  return SITEMAP_NAMES.map(n => ({ name: `${n}.xml` }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const entries = sitemapEntries(name.replace(/\.xml$/, ''), SITE_URL, HREFLANG_MAP, urlFor);
  if (!entries) return new Response('Not Found', { status: 404 });
  return new Response(urlsetXml(entries), { headers: { 'content-type': 'application/xml; charset=utf-8' } });
}
