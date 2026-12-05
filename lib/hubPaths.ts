// 가이드 허브 주소 — 영어는 접두 없음, 나머지 언어는 /<lang> 접두
import { DEFAULT_LANG, type Lang } from '@/lib/i18n';

export type HubKind = 'guides' | 'materials' | 'failure' | 'groove' | 'finder' | 'convert' | 'glossary' | 'gcalc' | 'compat' | 'measure' | 'vs' | 'media' | 'order';
const BASE: Record<HubKind, string> = {
  guides: '/guides',
  materials: '/materials',
  failure: '/guides/failure',
  groove: '/guides/groove',
  finder: '/tools/size-finder',
  convert: '/guides/convert',
  glossary: '/guides/glossary',
  gcalc: '/tools/groove-calculator',
  compat: '/guides/compatibility',
  measure: '/guides/measure',
  vs: '/guides/vs',
  media: '/guides/media',
  order: '/guides/ordering',
};
export const hubPath = (lang: Lang, kind: HubKind, code?: string): string =>
  `${lang === DEFAULT_LANG ? '' : `/${lang}`}${BASE[kind]}${code ? `/${code.toLowerCase()}` : ''}`;
export const HUB_KINDS: HubKind[] = ['guides', 'materials', 'failure', 'groove', 'finder', 'convert', 'glossary', 'gcalc', 'compat', 'measure', 'order'];

/** 매체별 질문형 가이드 주소 조각 — lib/catalog/materials.ts MEDIA_GUIDE의 media 키 → 영어 slug (목록 페이지 없음, 항상 slug와 함께 쓴다) */
export const MEDIA_SLUG = {
  steam: 'steam', hot_water: 'hot-water', mineral_oil: 'hydraulic-oil', fuel: 'fuel', food: 'food', high_temp: 'high-temperature',
  low_temp: 'low-temperature', ozone_weather: 'ozone-weathering', acid_chemical: 'acids-chemicals', refrigerant: 'refrigerant',
  brake_fluid: 'brake-fluid', semiconductor: 'semiconductor',
} as const;
export type MediaKey = keyof typeof MEDIA_SLUG;
export const MEDIA_SLUGS: string[] = Object.values(MEDIA_SLUG);
export const mediaKeyOf = (slug: string): MediaKey | undefined =>
  (Object.keys(MEDIA_SLUG) as MediaKey[]).find(k => MEDIA_SLUG[k] === slug);
export const mediaPath = (lang: Lang, key: MediaKey): string => hubPath(lang, 'media', MEDIA_SLUG[key]);

/** 재질 맞비교 페이지 (/guides/vs/<a>-vs-<b>) — 검색이 많은 짝만 (2026-11-29 백로그 4쌍, 2026-11-30 «nbr vs epdm»·«hnbr vs nbr»·«silicone vs fluorosilicone» 3쌍 추가) */
export const VS_PAIRS = [['NBR', 'FKM'], ['FKM', 'EPDM'], ['VMQ', 'EPDM'], ['FKM', 'FFKM'], ['NBR', 'EPDM'], ['NBR', 'HNBR'], ['VMQ', 'FVMQ']] as const;
export const vsSlug = (p: readonly [string, string]) => `${p[0]}-vs-${p[1]}`.toLowerCase();
export const vsPairOf = (slug: string) => VS_PAIRS.find(p => vsSlug(p) === slug);
