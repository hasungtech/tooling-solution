// 사이트맵 목차 — 서치콘솔에 제출된 주소(/sitemap.xml)는 그대로, 내용은 묶음 목록 (lib/sitemapData.ts)
import { indexXml } from '@/lib/sitemapData';
import { SITE_URL } from '../site';

export const dynamic = 'force-static';

export function GET() {
  return new Response(indexXml(SITE_URL), { headers: { 'content-type': 'application/xml; charset=utf-8' } });
}
