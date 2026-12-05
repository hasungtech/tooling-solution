// 검색엔진·AI 검색(GEO) 공용 설정 — JSON-LD · llms.txt · IndexNow가 여기서 읽는다.
//
// 주력 시장은 한국을 제외한 세계 모든 국가다 (대표 결정 2026-11-04) — 구조화 데이터의 기준 언어는 영어,
// areaServed는 전 세계(Worldwide)로 둔다. 가격·납기·재고·금형 정보는 어디에도 넣지 않는다.

import { CATALOG_COUNT, COUNT_BY_STD } from '@/lib/catalog/data';
import { MATERIALS } from '@/lib/catalog/materials';
import { FACTS } from '@/lib/facts';
import { LANG_META, SITE_URL, urlFor } from '@/app/site';
import type { Lang } from '@/lib/i18n';

/** IndexNow 키 — public/<키>.txt 로 공개 서빙된다 (Bing·Yandex·Naver·Seznam 등에 새 URL 즉시 통보). 비밀값 아님. */
export const INDEXNOW_KEY = 'f80d8c78125adf33bbc8f6337436f252';

export const MATERIAL_CODES = MATERIALS.map(m => m.code);

/** 페이지별 JSON-LD — 회사(Organization) · 사이트(WebSite) · 서비스(Service) */
export function jsonLd(lang: Lang) {
  const m = LANG_META[lang];
  const org = {
    '@type': 'Organization',
    '@id': `${SITE_URL}/#org`,
    name: FACTS.brand,
    url: SITE_URL,
    logo: `${SITE_URL}/icon.svg`,
    parentOrganization: { '@type': 'Organization', name: FACTS.parent },
    areaServed: 'Worldwide',
    knowsAbout: ['O-rings', 'AS568', 'JIS B 2401', 'ISO 3601', 'elastomer seals', 'groove design', ...MATERIAL_CODES],
    ...(FACTS.email ? { email: FACTS.email } : {}),
    ...(FACTS.phone ? { telephone: FACTS.phone } : {}),
    address: { '@type': 'PostalAddress', addressCountry: 'KR' },
  };
  const site = {
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#site`,
    url: SITE_URL,
    name: FACTS.brand,
    inLanguage: m.htmlLang,
    publisher: { '@id': `${SITE_URL}/#org` },
  };
  const service = {
    '@type': 'Service',
    '@id': `${urlFor(lang)}#service`,
    name: m.title,
    description: m.description,
    url: urlFor(lang),
    inLanguage: m.htmlLang,
    provider: { '@id': `${SITE_URL}/#org` },
    areaServed: 'Worldwide',
    serviceType: 'Industrial O-ring manufacturing and AI-assisted quoting',
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: `Standard O-ring sizes (${CATALOG_COUNT})`,
      itemListElement: Object.entries(COUNT_BY_STD).map(([std, n]) => ({
        '@type': 'OfferCatalog',
        name: `${std} — ${n} sizes, ${MATERIAL_CODES.join(' / ')}`,
      })),
    },
  };
  return { '@context': 'https://schema.org', '@graph': [org, site, service] };
}
