import { DEFAULT_LANG, LANGS, T, type Lang } from '@/lib/i18n';

/** 대표 주소 — layout(metadata)·robots·sitemap·리다이렉트가 공유하는 단일 출처 */
// 도메인 확정 전 — Vercel 환경 변수 SITE_URL로 바꾼다 (끝에 / 없이)
export const SITE_URL = process.env.SITE_URL || 'https://tooling-solution.vercel.app';

/**
 * 검색엔진 소유 확인(HTML 태그 방식) — 서치콘솔이 주는 content 값을 Vercel 환경 변수에 넣고 재배포하면
 * 모든 페이지 <head>에 meta 태그가 들어간다. 값이 없으면 태그를 넣지 않는다.
 *   GOOGLE_SITE_VERIFICATION → <meta name="google-site-verification">
 *   BING_SITE_VERIFICATION   → <meta name="msvalidate.01">
 */
export const SITE_VERIFICATION = {
  ...(process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : {}),
  ...(process.env.BING_SITE_VERIFICATION ? { other: { 'msvalidate.01': process.env.BING_SITE_VERIFICATION } } : {}),
};

/**
 * 언어별 경로 — «URL이 언어의 단일 출처»다.
 * 영어가 루트(/)이고, 나머지 공개 언어는 /<code> 하위 주소를 갖는다.
 * 하위 주소를 두는 이유: 검색엔진은 화면 안에서만 바뀌는 언어를 인식하지 못한다.
 */
export const SUB_LANGS = LANGS.filter((l): l is Exclude<Lang, typeof DEFAULT_LANG> => l !== DEFAULT_LANG);
export type SubLang = (typeof SUB_LANGS)[number];

export const pathFor = (lang: Lang): string => (lang === DEFAULT_LANG ? '/' : `/${lang}`);
export const urlFor = (lang: Lang): string => (lang === DEFAULT_LANG ? SITE_URL : `${SITE_URL}/${lang}`);

interface LangMeta {
  /** <html lang> 값 */
  htmlLang: string;
  /** hreflang 값 */
  hreflang: string;
  /** og:locale */
  ogLocale: string;
  /** 글 방향 — 아랍어만 rtl */
  dir: 'ltr' | 'rtl';
  /** 언어 자기 이름 (메뉴) */
  name: string;
  title: string;
  description: string;
}

const CODES: Record<Lang, Pick<LangMeta, 'htmlLang' | 'hreflang' | 'ogLocale' | 'dir'>> = {
  en: { htmlLang: 'en', hreflang: 'en', ogLocale: 'en_US', dir: 'ltr' },
  zh: { htmlLang: 'zh-CN', hreflang: 'zh-Hans', ogLocale: 'zh_CN', dir: 'ltr' },
  'zh-tw': { htmlLang: 'zh-TW', hreflang: 'zh-Hant', ogLocale: 'zh_TW', dir: 'ltr' },
  ja: { htmlLang: 'ja', hreflang: 'ja', ogLocale: 'ja_JP', dir: 'ltr' },
  de: { htmlLang: 'de', hreflang: 'de', ogLocale: 'de_DE', dir: 'ltr' },
  es: { htmlLang: 'es', hreflang: 'es', ogLocale: 'es_ES', dir: 'ltr' },
  fr: { htmlLang: 'fr', hreflang: 'fr', ogLocale: 'fr_FR', dir: 'ltr' },
  pt: { htmlLang: 'pt-BR', hreflang: 'pt', ogLocale: 'pt_BR', dir: 'ltr' },
  ru: { htmlLang: 'ru', hreflang: 'ru', ogLocale: 'ru_RU', dir: 'ltr' },
  ar: { htmlLang: 'ar', hreflang: 'ar', ogLocale: 'ar_AR', dir: 'rtl' },
  hi: { htmlLang: 'hi', hreflang: 'hi', ogLocale: 'hi_IN', dir: 'ltr' },
  id: { htmlLang: 'id', hreflang: 'id', ogLocale: 'id_ID', dir: 'ltr' },
  vi: { htmlLang: 'vi', hreflang: 'vi', ogLocale: 'vi_VN', dir: 'ltr' },
  th: { htmlLang: 'th', hreflang: 'th', ogLocale: 'th_TH', dir: 'ltr' },
  tr: { htmlLang: 'tr', hreflang: 'tr', ogLocale: 'tr_TR', dir: 'ltr' },
  it: { htmlLang: 'it', hreflang: 'it', ogLocale: 'it_IT', dir: 'ltr' },
  pl: { htmlLang: 'pl', hreflang: 'pl', ogLocale: 'pl_PL', dir: 'ltr' },
  ko: { htmlLang: 'ko', hreflang: 'ko', ogLocale: 'ko_KR', dir: 'ltr' },
};

export const LANG_META: Record<Lang, LangMeta> = Object.fromEntries(
  LANGS.map(l => [l, { ...CODES[l], name: T[l].langName, title: T[l].metaTitle, description: T[l].metaDesc }])
) as Record<Lang, LangMeta>;

/** 모든 언어 페이지가 서로를 가리키는 hreflang 지도 (x-default = 영어) */
export const HREFLANG_MAP: Record<string, string> = {
  ...Object.fromEntries(LANGS.map(l => [LANG_META[l].hreflang, urlFor(l)])),
  'x-default': SITE_URL,
};

/** 주소에서 언어 추출 — 인라인 스크립트(layout)와 같은 규칙 */
export const langFromPath = (pathname: string): Lang => {
  const seg = pathname.split('/')[1];
  return (LANGS as readonly string[]).includes(seg) ? (seg as Lang) : DEFAULT_LANG;
};
