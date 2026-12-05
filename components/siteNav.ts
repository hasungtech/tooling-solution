// 공통 메뉴 항목 (서버 전용) — 홈은 같은 페이지 앵커, 다른 페이지는 언어별 홈 주소 + 앵커
import { pathFor } from '@/app/site';
import { hubT } from '@/lib/hub';
import { hubPath } from '@/lib/hubPaths';
import { LANGS, T, type Lang } from '@/lib/i18n';
import { SIZES_LABEL, sizesHref } from '@/lib/specLabels';
import type { NavItem } from './SiteHeader';

export type NavKey = 'home' | 'sizes' | 'guides' | 'other';

export function navItems(lang: Lang, at: NavKey): NavItem[] {
  const t = T[lang];
  const home = at === 'home' ? '' : pathFor(lang);
  return [
    { href: `${home}#ask`, label: t.nav1 },
    { href: sizesHref(lang), label: SIZES_LABEL[lang], current: at === 'sizes' },
    { href: hubPath(lang, 'guides'), label: hubT(lang).guides, current: at === 'guides' },
    { href: `${home}#global`, label: t.nav4 },
  ];
}

/** 언어별 같은 페이지 주소 표 */
export const langHrefs = (fn: (l: Lang) => string): Record<Lang, string> =>
  Object.fromEntries(LANGS.map(l => [l, fn(l)])) as Record<Lang, string>;
