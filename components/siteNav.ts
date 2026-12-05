// 공통 메뉴 항목 (서버 전용) — 홈은 같은 페이지 앵커, 다른 페이지는 언어별 홈 주소 + 앵커
import { pathFor } from '@/app/site';
import { LANGS, T, type Lang } from '@/lib/i18n';
import type { NavItem } from './SiteHeader';

export type NavKey = 'home' | 'other';

const NAV: Partial<Record<Lang, { products: string; factory: string; contact: string }>> = {
  ko: { products: '제품', factory: '생산', contact: '회사·연락처' },
  ja: { products: '製品', factory: '生産', contact: '会社・連絡先' },
  zh: { products: '产品', factory: '生产', contact: '公司·联系' },
  en: { products: 'Products', factory: 'Manufacturing', contact: 'Company' },
};

export function navItems(lang: Lang, at: NavKey): NavItem[] {
  const t = T[lang];
  const n = NAV[lang] ?? NAV.en!;
  const home = at === 'home' ? '' : pathFor(lang);
  return [
    { href: `${home}#ask`, label: t.nav1 },
    { href: `${home}#find`, label: n.products },
    { href: `${home}#factory`, label: n.factory },
    { href: `${home}#contact`, label: n.contact },
  ];
}

/** 언어별 같은 페이지 주소 표 */
export const langHrefs = (fn: (l: Lang) => string): Record<Lang, string> =>
  Object.fromEntries(LANGS.map(l => [l, fn(l)])) as Record<Lang, string>;
