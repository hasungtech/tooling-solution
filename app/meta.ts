import type { Metadata } from 'next';
import type { Lang } from '@/lib/i18n';
import { HREFLANG_MAP, LANG_META, pathFor, urlFor } from './site';

/** 공유 미리보기 그림 — 하위 페이지가 openGraph를 따로 쓰면 루트 그림이 빠지므로 모든 페이지에 직접 붙인다 */
export const OG_IMAGES = [{ url: '/opengraph-image.png', width: 1200, height: 630, alt: 'Tooling Solution — solid carbide drills, end mills, reamers and taps from Korea, quoted by an AI engineer' }];

/**
 * 언어 페이지 메타데이터 — 제목·설명은 해당 언어로, canonical은 자기 주소로,
 * hreflang은 18개 언어 전부를 서로 가리킨다 (x-default = 영어).
 */
export function metaFor(lang: Lang): Metadata {
  const m = LANG_META[lang];
  return {
    title: m.title,
    description: m.description,
    alternates: { canonical: pathFor(lang), languages: HREFLANG_MAP },
    openGraph: {
      type: 'website',
      siteName: 'Tooling Solution',
      title: m.title,
      description: m.description,
      url: urlFor(lang),
      locale: m.ogLocale,
      images: OG_IMAGES,
    },
    twitter: { card: 'summary_large_image', title: m.title, description: m.description, images: ['/twitter-image.png'] },
  };
}
