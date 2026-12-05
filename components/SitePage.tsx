import { LangProvider } from '@/components/LangContext';
import { MotionProvider } from '@/components/MotionContext';
import SiteHeader from '@/components/SiteHeader';
import { langHrefs, navItems } from '@/components/siteNav';
import { pathFor } from '@/app/site';
import AskSection from '@/components/AskSection';
import GlobalSection from '@/components/GlobalSection';
import Footer from '@/components/Footer';
import JsonLd from '@/components/JsonLd';
import HomeFaq from '@/components/HomeFaq';
import HomeResources from '@/components/HomeResources';
import { T, type Lang } from '@/lib/i18n';

/** 모든 언어 페이지의 공통 구성 — 언어는 URL에서 받아 내려준다 */
export default function SitePage({ lang }: { lang: Lang }) {
  return (
    <LangProvider lang={lang}>
      <JsonLd lang={lang} />
      <MotionProvider autoMotion>
        <SiteHeader minimal lang={lang} brandHref="#ask" items={navItems(lang, 'home')} langHrefs={langHrefs(pathFor)} ariaLang={T[lang].ariaLang} />
        <main>
          <AskSection />
          <HomeResources lang={lang} />
          <GlobalSection />
          <HomeFaq lang={lang} />
          <Footer lang={lang} />
        </main>
      </MotionProvider>
    </LangProvider>
  );
}
