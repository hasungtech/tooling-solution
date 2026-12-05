// 규격·가이드 페이지 공통 머리·꼬리 — 홈과 같은 로고·메뉴·언어 선택·푸터를 쓴다 (디자인 통일, 2026-11-07)
import Footer from '@/components/Footer';
import SiteHeader from '@/components/SiteHeader';
import { langHrefs, navItems, type NavKey } from '@/components/siteNav';
import { T, type Lang } from '@/lib/i18n';
import { pathFor } from '@/app/site';

/** 홈 주소에 앵커를 붙인다 — '/' + '#ask' → '/#ask', '/de' + '#ask' → '/de#ask' */
const homeAnchor = (lang: Lang, hash: string) => `${pathFor(lang)}${hash}`;

/** at: 지금 있는 메뉴(밑줄 표시), altHref: 같은 페이지의 언어판 주소 (없으면 영어 전용 → 언어 선택 숨김) */
export function Top({ lang, at = 'other', altHref }: { lang: Lang; at?: NavKey; altHref?: (l: Lang) => string }) {
  return <SiteHeader lang={lang} brandHref={pathFor(lang)} items={navItems(lang, at)} langHrefs={altHref ? langHrefs(altHref) : undefined} ariaLang={T[lang].ariaLang} />;
}

/** 공통 꼬리 — 홈과 같은 푸터. 언어 링크는 같은 페이지의 언어판을 가리킨다 (검색엔진이 언어판을 서로 찾게) */
export function Foot({ lang, altHref }: { lang: Lang; altHref?: (l: Lang) => string }) {
  return <Footer lang={lang} altHref={altHref} showLangs={!!altHref} />;
}

export { homeAnchor };
