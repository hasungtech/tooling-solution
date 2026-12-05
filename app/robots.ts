import type { MetadataRoute } from 'next';
import { SITE_URL } from './site';

/**
 * 검색·AI 크롤러 수집 규칙. /robots.txt 로 자동 서빙된다.
 *
 * API 경로만 막는다 — 견적 API는 색인 대상이 아니고, 크롤러가 호출하면
 * 불필요한 AI 비용이 발생한다. 나머지 공개 페이지는 전부 수집을 허용한다.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/api/', '/admin/'] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
