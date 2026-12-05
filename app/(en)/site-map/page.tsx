// 사이트 지도 (HTML) — 핵심 페이지(사이트맵 core) 전부를 언어별로 링크한다. 검색엔진이 아직 모르는 페이지를 링크로 찾게 하는 용도
// (2026-11-29 색인 개선: 핵심 560쪽 중 359쪽이 «Google에 알려지지 않은 URL»). 모든 페이지 푸터에서 연결한다.
import type { Metadata } from 'next';
import Link from 'next/link';
import { MATERIALS, MEDIA_GUIDE } from '@/lib/catalog/materials';
import { fmt, hubT } from '@/lib/hub';
import { CHART_T } from '@/lib/chartI18n';
import { CHART_STDS, chartPath, stdShortOf } from '@/lib/specPage';
import { ORDER_T } from '@/lib/orderI18n';
import { VS_PAIRS, hubPath, mediaPath, vsSlug, type HubKind, type MediaKey } from '@/lib/hubPaths';
import { LANGS, type Lang } from '@/lib/i18n';
import { SIZES_LABEL, sizesHref } from '@/lib/specLabels';
import { Foot, Top } from '../o-ring/Chrome';
import { LANG_META, SITE_URL, pathFor } from '@/app/site';
import s from '@/app/legal.module.css';

export const metadata: Metadata = {
  title: 'Site Map — All O-Ring Guides, Tools and Size Charts in 18 Languages',
  description: 'Every O-Ring Solution guide, tool and size chart in 18 languages: material guides, media compatibility, groove design, size finder and AS568 / ISO 3601 / JIS charts.',
  alternates: { canonical: '/site-map' },
};

function links(l: Lang): [string, string][] {
  const t = hubT(l);
  const hub = (k: HubKind, label: string): [string, string] => [hubPath(l, k), label];
  return [
    [pathFor(l), LANG_META[l].name],
    [sizesHref(l), SIZES_LABEL[l]],
    ...CHART_STDS.map(std => [chartPath(std, l), fmt(CHART_T[l].h1, { std: stdShortOf(std, l) })] as [string, string]),
    hub('guides', t.guides),
    hub('materials', t.nav.materials),
    ...MATERIALS.map(m => [hubPath(l, 'materials', m.code), m.code] as [string, string]),
    hub('compat', t.compat.nav),
    ...VS_PAIRS.map(p => [hubPath(l, 'vs', vsSlug(p)), `${p[0]} vs ${p[1]}`] as [string, string]),
    ...MEDIA_GUIDE.map(g => [mediaPath(l, g.media as MediaKey), t.mediaPage.names[g.media as MediaKey]] as [string, string]),
    hub('failure', t.nav.failure),
    hub('groove', t.nav.groove),
    hub('gcalc', t.gcalc.nav),
    hub('finder', t.nav.finder),
    hub('measure', t.measure.nav),
    hub('order', ORDER_T[l].nav),
    hub('convert', t.convert.nav),
    hub('glossary', t.glossary.nav),
  ];
}

export default function SiteMapPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebPage', name: 'Site map', url: `${SITE_URL}/site-map`, inLanguage: 'en', publisher: { '@id': `${SITE_URL}/#org` } }) }} />
      <Top lang="en" />
      <main className={s.wrap} lang="en" dir="ltr">
        <h1 className={s.title}>Site map</h1>
        <p className={s.p}>All guides, tools and size charts, in every language.</p>
        {LANGS.map(l => (
          <section key={l} lang={LANG_META[l].htmlLang} dir={LANG_META[l].dir}>
            <h2 className={s.h2}>{LANG_META[l].name}</h2>
            <p className={s.p} style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 14px' }}>
              {links(l).map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}
            </p>
          </section>
        ))}
      </main>
      <Foot lang="en" />
    </>
  );
}
