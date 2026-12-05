// 사이트 지도 (HTML) — 공개 언어별 홈과 주요 구역을 링크한다. 모든 페이지 푸터에서 연결한다.
import type { Metadata } from 'next';
import Link from 'next/link';
import { LANGS } from '@/lib/i18n';
import { Foot, Top } from '@/components/PageChrome';
import { LANG_META, SITE_URL, pathFor } from '@/app/site';
import s from '@/app/legal.module.css';

export const metadata: Metadata = {
  title: 'Site Map — Tooling Solution',
  description: 'Every Tooling Solution page: AI quotation, carbide drills, end mills and reamers, manufacturing and company information, in English, Chinese, Japanese and Korean.',
  alternates: { canonical: '/site-map' },
};

export default function SiteMapPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebPage', name: 'Site map', url: `${SITE_URL}/site-map`, inLanguage: 'en', publisher: { '@id': `${SITE_URL}/#org` } }) }} />
      <Top lang="en" />
      <main className={s.wrap} lang="en" dir="ltr">
        <h1 className={s.title}>Site map</h1>
        {LANGS.map(l => (
          <section key={l} lang={LANG_META[l].htmlLang} dir={LANG_META[l].dir}>
            <h2 className={s.h2}>{LANG_META[l].name}</h2>
            <p className={s.p} style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 14px' }}>
              {['', '#ask', '#find', '#factory', '#contact'].map(a => <Link key={a} href={`${pathFor(l)}${a}`}>{a ? a.slice(1) : 'home'}</Link>)}
            </p>
          </section>
        ))}
        <p className={s.p}><Link href="/guide">How to order · Glossary</Link> · <Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link></p>
      </main>
      <Foot lang="en" />
    </>
  );
}
