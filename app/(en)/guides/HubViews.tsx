import { OG_IMAGES } from '@/app/meta';
// 가이드 허브 화면 — 목록·재질 가이드·매체별 질문형 가이드·고장 진단·홈 설계·규격 찾기. 영어(/...)와 17개 언어(/<lang>/...)가 같은 화면을 쓴다.
// 기술 수치는 lib/catalog·lib/calc, 문구는 lib/hub. 가격·납기·재고·금형 정보는 넣지 않는다.

import { glueTail } from '@/lib/glueTail';
import { boostOf, faqLd as boostFaqLd, type PageBoost } from '@/lib/hub/boost';
import { INCH_T } from '@/lib/inchI18n';
import { MAT_FAQ_T } from '@/lib/materialFaqI18n';
import { ORDER_T } from '@/lib/orderI18n';
import { CHART_T } from '@/lib/chartI18n';
import { POPULAR, POPULAR_H } from '@/lib/popular';
import { byKey } from '@/lib/catalog/search';
import { CORE_UPDATED } from '@/lib/sitemapData';
import type { Metadata } from 'next';
import Link from 'next/link';
import { MATERIALS, MEDIA_GUIDE } from '@/lib/catalog/materials';
import { grooveDesign, type GrooveApp } from '@/lib/calc';
import { FACTS } from '@/lib/facts';
import { fmt, hubT } from '@/lib/hub';
import type { GlossaryKey } from '@/lib/hub/types';
import { MEDIA_SLUG, VS_PAIRS, hubPath, mediaPath, vsPairOf, vsSlug, type HubKind, type MediaKey } from '@/lib/hubPaths';
import { LANGS, type Lang } from '@/lib/i18n';
import { SPEC_T } from '@/lib/specI18n';
import { CHART_STDS, SPEC_PAGE_STDS, chartPath, stdLabelOf, stdShortOf, displayName, specPageRecords, specPath, sizesPath } from '@/lib/specPage';
import { CATALOG, CATALOG_COUNT } from '@/lib/catalog/data';
import { crossReference } from '@/lib/catalog/search';
import { LANG_META, SITE_URL, pathFor } from '@/app/site';
import { Foot, Top, homeAnchor } from '../o-ring/Chrome';
import s from '../o-ring/spec.module.css';
import SizeFinder from './SizeFinder';
import GrooveCalc from './GrooveCalc';
import { PrintButton } from '../o-ring/PrintButton';

const abs = (p: string) => `${SITE_URL}${p}`;
const CODES = MATERIALS.map(m => m.code);
export const MATERIAL_SLUGS = CODES.map(c => c.toLowerCase());
export const codeOf = (slug: string) => CODES.find(c => c.toLowerCase() === slug);

/** 검색 결과에서 잘리지 않게 — 70자를 넘으면 브랜드 꼬리를 뗀다 (브랜드는 og:site_name에 남는다) */
const fitTitle = (t: string) => (t.length > 70 ? t.replace(/\s*\|\s*O-Ring Solution$/, '') : t);

function meta(lang: Lang, kind: HubKind, rawTitle: string, rawDesc: string, code?: string, vars: Record<string, string | number> = {}): Metadata {
  // 시장별 보강(lib/hub/boost.ts) — 그 언어 검색어로 제목·설명을 바꾼다
  const b = boostOf(lang, kind, code);
  const title = fitTitle(b?.title ?? rawTitle);
  const description = b?.desc ? fmt(b.desc, vars) : rawDesc;
  return {
    title,
    description,
    alternates: {
      canonical: hubPath(lang, kind, code),
      languages: { ...Object.fromEntries(LANGS.map(l => [LANG_META[l].hreflang, abs(hubPath(l, kind, code))])), 'x-default': abs(hubPath('en', kind, code)) },
    },
    openGraph: { type: 'article', siteName: FACTS.brand, title, description, url: abs(hubPath(lang, kind, code)), locale: LANG_META[lang].ogLocale, images: OG_IMAGES },
  };
}

export function hubMetadata(lang: Lang, kind: HubKind, code?: string): Metadata {
  const t = hubT(lang);
  const n = FACTS.materialCount;
  switch (kind) {
    case 'materials': {
      if (code) {
        const m = t.materials.items[code as keyof typeof t.materials.items];
        const temp = m.temp.split(' (')[0];
        return meta(lang, kind, fmt(t.materials.page.metaTitle, { code, temp }), fmt(t.materials.page.metaDesc, { code, temp, moq: FACTS.moq }), code);
      }
      return meta(lang, kind, t.materials.metaTitle, fmt(t.materials.metaDesc, { n }));
    }
    case 'failure': return meta(lang, kind, t.failure.metaTitle, t.failure.metaDesc);
    case 'groove': return meta(lang, kind, t.groove.metaTitle, t.groove.metaDesc);
    case 'finder': return meta(lang, kind, t.finder.metaTitle, t.finder.metaDesc);
    case 'convert': return meta(lang, kind, t.convert.metaTitle, t.convert.metaDesc);
    case 'gcalc': return meta(lang, kind, t.gcalc.metaTitle, t.gcalc.metaDesc);
    case 'glossary': return meta(lang, kind, t.glossary.metaTitle, fmt(t.glossary.metaDesc, { count: GLOSSARY_KEYS.length }));
    case 'vs': {
      const p = vsPairOf(code ?? '')!;
      const v = { a: p[0], b: p[1] };
      return meta(lang, kind, fmt(t.vs.metaTitle, v), fmt(t.vs.metaDesc, v), code);
    }
    case 'measure': return meta(lang, kind, t.measure.metaTitle, t.measure.metaDesc);
    case 'order': { const o = ORDER_T[lang]; const v = orderVars(); return meta(lang, kind, fmt(o.metaTitle, v), fmt(o.metaDesc, v)); }
    case 'compat': return meta(lang, kind, t.compat.metaTitle, fmt(t.compat.metaDesc, { m: MEDIA_GUIDE.length, n: FACTS.materialCount }));
    case 'media': {
      const k = code as MediaKey;
      const v = mediaVars(lang, k);
      const g = MEDIA_GUIDE.find(x => x.media === k)!;
      return meta(lang, kind, fmt(t.mediaPage.metaTitle, v), fmt(g.avoid.length ? t.mediaPage.metaDesc : t.mediaPage.metaDescNoAvoid, v), MEDIA_SLUG[k], v);
    }
    default: return meta(lang, kind, t.guidesMeta.title, fmt(t.guidesMeta.desc, { n }));
  }
}

function Shell({ lang, kind, code, crumbs, children, ld, extraLd = [] }: { lang: Lang; kind: HubKind; code?: string; crumbs: [string, string?][]; children: React.ReactNode; ld: object; extraLd?: object[] }) {
  const t = hubT(lang);
  const m = LANG_META[lang];
  const items = [[t.home, pathFor(lang)], ...crumbs] as [string, string?][];
  const fullLd = {
    '@context': 'https://schema.org',
    '@graph': [
      // dateModified — 사이트맵 lastmod와 같은 값 (lib/sitemapData CORE_UPDATED). AI 검색이 최신성을 본다
      { ...ld, inLanguage: m.htmlLang, url: abs(hubPath(lang, kind, code)), dateModified: CORE_UPDATED, publisher: { '@id': `${SITE_URL}/#org` } },
      { '@type': 'BreadcrumbList', itemListElement: items.map(([name, href], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(href ?? hubPath(lang, kind, code)) })) },
      ...extraLd,
    ],
  };
  return (
    <div className={s.page} lang={m.htmlLang} dir={m.dir}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(fullLd).replace(/</g, '\\u003c') }} />
      <Top lang={lang} at="guides" altHref={l => hubPath(l, kind, code)} />
      <main className={s.wrap}>
        <div className={s.crumb}>
          {items.map(([name, href], i) => (
            <span key={i}>
              {i > 0 && <span className={s.sep}>›</span>}
              {href && i < items.length - 1 ? <Link href={href}><bdi>{name}</bdi></Link> : <b><bdi>{name}</bdi></b>}
            </span>
          ))}
        </div>
        {children}
        <div className={s.chips} style={{ margin: '8px 0 24px' }}>
          {(['materials', 'failure', 'groove', 'finder'] as HubKind[]).filter(k => k !== kind || code).map(k => (
            <Link key={k} href={hubPath(lang, k)}>{t.nav[k as 'materials']}</Link>
          ))}
          {kind !== 'convert' && <Link href={hubPath(lang, 'convert')}>{t.convert.nav}</Link>}
          {kind !== 'gcalc' && <Link href={hubPath(lang, 'gcalc')}>{t.gcalc.nav}</Link>}
          {kind !== 'glossary' && <Link href={hubPath(lang, 'glossary')}>{t.glossary.nav}</Link>}
          {kind !== 'compat' && <Link href={hubPath(lang, 'compat')}>{t.compat.nav}</Link>}
          {kind !== 'measure' && <Link href={hubPath(lang, 'measure')}>{t.measure.nav}</Link>}
          {kind !== 'order' && <Link href={hubPath(lang, 'order')}>{ORDER_T[lang].nav}</Link>}
          <Link href={sizesPath(lang)}>{SITE_SIZES(lang)}</Link>
          {CHART_STDS.map(std => <Link key={std} href={chartPath(std, lang)}>{fmt(CHART_T[lang].h1, { std: stdShortOf(std, lang) })}</Link>)}
        </div>
        {/* 자주 찾는 규격 — 가이드(특히 색인이 잘 되는 매체 가이드)에서 규격 페이지로 길을 낸다 (2026-12-02 규격 표본 26/36 «구글이 모름») */}
        <div style={{ margin: '0 0 24px' }}>
          <h2 className={s.h2} style={{ fontSize: 18 }}>{POPULAR_H[lang]}</h2>
          <div className={s.chips}>
            {POPULAR.map(k => byKey(k)).filter((r): r is NonNullable<typeof r> => !!r).map(r => <Link key={r.key} href={specPath(r, lang)} dir="ltr">{displayName(r)}</Link>)}
          </div>
        </div>
      </main>
      <Foot lang={lang} altHref={l => hubPath(l, kind, code)} />
    </div>
  );
}

// 규격 목록 링크 이름은 규격 페이지 사전에서 (lib/specI18n)
const SITE_SIZES = (lang: Lang) => SPEC_T[lang].sizes;

function AskBox({ lang, title, text, ex }: { lang: Lang; title: string; text: string; ex: string }) {
  return (
    <a className={s.ask} href={homeAnchor(lang, '#ask')}>
      <div><h3>{title}</h3><p>{glueTail(text)}</p></div>
      <div className={s.askIn}>{glueTail(ex)}</div>
    </a>
  );
}

export function GuidesIndexView({ lang }: { lang: Lang }) {
  const t = hubT(lang);
  const cards: [HubKind, string, string][] = [
    ['materials', t.materials.h1, t.materials.lead],
    ['failure', t.failure.h1, t.failure.lead],
    ['groove', t.groove.h1, t.groove.lead],
    ['finder', t.finder.h1, t.finder.lead],
    ['convert', t.convert.h1, t.convert.lead],
    ['gcalc', t.gcalc.h1, t.gcalc.lead],
    ['glossary', t.glossary.h1, t.glossary.lead],
    ['measure', t.measure.h1, t.measure.lead],
    ['compat', t.compat.h1, fmt(t.compat.lead, { m: MEDIA_GUIDE.length, n: FACTS.materialCount })],
    ['order', ORDER_T[lang].h1, fmt(ORDER_T[lang].lead, orderVars())],
  ];
  return (
    <Shell lang={lang} kind="guides" crumbs={[[t.guides]]} ld={{ '@type': 'CollectionPage', name: t.guides }}>
      <h1 className={s.h1} style={{ marginTop: 16 }}>{t.guides}</h1>
      <div className={s.grid2} style={{ margin: '20px 0 30px' }}>
        {cards.map(([k, h, p]) => (
          <Link key={k} href={hubPath(lang, k)} className={s.fig} style={{ textDecoration: 'none', color: 'inherit' }}>
            <h2 className={s.h2}>{h}</h2>
            <p className={s.sub} style={{ margin: 0 }}>{glueTail(p)}</p>
          </Link>
        ))}
      </div>
      <section className={s.block}>
        <h2 className={s.h2}>{t.mediaPage.indexH}</h2>
        <MediaLinks lang={lang} />
      </section>
      <section className={s.block}>
        <h2 className={s.h2}>{t.vs.indexH}</h2>
        <div className={s.chips}>{VS_PAIRS.map(p => <Link key={vsSlug(p)} href={hubPath(lang, 'vs', vsSlug(p))} dir="ltr">{p[0]} vs {p[1]}</Link>)}</div>
      </section>
    </Shell>
  );
}

export function MaterialsIndexView({ lang }: { lang: Lang }) {
  const t = hubT(lang);
  const T = t.materials;
  const b = boostOf(lang, 'materials');
  return (
    <Shell lang={lang} kind="materials" crumbs={[[t.guides, hubPath(lang, 'guides')], [t.nav.materials]]} ld={{ '@type': 'CollectionPage', name: T.h1 }} extraLd={b?.faq ? [boostFaqLd(b.faq)] : []}>
      <h1 className={s.h1} style={{ marginTop: 16 }}>{T.h1}<small>{fmt(T.h1sub, { n: FACTS.materialCount })}</small></h1>
      <p className={s.lead}>{glueTail(T.lead)}</p>
      <section className={s.block} style={{ marginTop: 24 }}>
        <h2 className={s.h2}>{T.compoundsH}</h2>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th>{T.colCompound}</th><th>{T.colTemp}</th><th>{T.colBest}</th></tr></thead>
            <tbody>
              {CODES.map(c => {
                const m = T.items[c as keyof typeof T.items];
                return <tr key={c}><td dir="ltr"><Link href={hubPath(lang, 'materials', c)}>{c}</Link></td><td>{m.temp}</td><td>{m.summary}</td></tr>;
              })}
            </tbody>
          </table>
        </div>
      </section>
      <section className={s.block}>
        <h2 className={s.h2}>{T.mediaH}</h2>
        <p className={s.sub}>{glueTail(T.mediaSub)}</p>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th>{T.colMedium}</th><th>{T.colRec}</th><th>{T.colAvoid}</th><th>{T.colNote}</th></tr></thead>
            <tbody>
              {MEDIA_GUIDE.map(g => {
                const md = T.media[g.media as keyof typeof T.media];
                return (
                  <tr key={g.media}>
                    <td><b><Link href={mediaPath(lang, g.media as MediaKey)}>{md?.label ?? g.media}</Link></b></td>
                    <td dir="ltr">{g.best.join(' › ')}</td>
                    <td dir="ltr">{g.avoid.join(', ') || '—'}</td>
                    <td>{md?.note ?? ''}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      <BoostBlocks b={b} />
      <AskBox lang={lang} title={T.askTitle} text={T.askText} ex={T.askEx} />
    </Shell>
  );
}

export function MaterialView({ lang, code }: { lang: Lang; code: string }) {
  const t = hubT(lang);
  const T = t.materials;
  const P = T.page;
  const m = T.items[code as keyof typeof T.items];
  const good = MEDIA_GUIDE.filter(g => g.best.includes(code as never));
  const bad = MEDIA_GUIDE.filter(g => g.avoid.includes(code as never));
  const v = { code, moq: FACTS.moq };
  const h1 = boostOf(lang, 'materials', code)?.h1 ?? fmt(P.h1, v);
  // FAQ — 답은 데이터에서 (온도·권장·금지 매체·최소 수량·규격 수) (2026-12-04 재질 페이지 «미색인» 3→30)
  const F = MAT_FAQ_T[lang];
  const mname = (g: (typeof MEDIA_GUIDE)[number]) => t.mediaPage.names[g.media as MediaKey];
  const fv = { code, temp: m.temp, good: good.map(mname).join(t.mediaPage.sep), bad: bad.map(mname).join(t.mediaPage.sep), moq: FACTS.moq, count: CATALOG_COUNT.toLocaleString('en-US') };
  const faq: [string, string][] = [
    [fmt(F.q1, fv), fmt(F.a1, fv)],
    [fmt(F.q2, fv), fmt(good.length ? F.a2 : F.a2none, fv)],
    [fmt(F.q3, fv), fmt(bad.length ? F.a3 : F.a3none, fv)],
    [fmt(F.q4, fv), fmt(F.a4, fv)],
  ];
  return (
    <Shell lang={lang} kind="materials" code={code} crumbs={[[t.guides, hubPath(lang, 'guides')], [t.nav.materials, hubPath(lang, 'materials')], [code]]} ld={{ '@type': 'TechArticle', headline: h1, about: m.name }} extraLd={[boostFaqLd(faq)]}>
      <div className={s.eyebrow} style={{ marginTop: 18 }}>{P.eyebrow}</div>
      <h1 className={s.h1}>{h1}<small>{glueTail(m.name)}</small></h1>
      <p className={s.lead}>{glueTail(m.summary)}</p>
      <div className={s.dims} style={{ gridTemplateColumns: '1fr' }}>
        <div><div className={s.k}>{P.tempLabel}</div><div className={s.v}>{m.temp}</div><div className={s.i}>{P.tempNote}</div></div>
      </div>
      <div className={s.cta}>
        <a className={`${s.btn} ${s.primary}`} href={`${pathFor(lang)}?q=${encodeURIComponent(`${code} O-ring `)}#ask`}>{fmt(P.quote, v)}</a>
        <Link className={`${s.btn} ${s.secondary}`} href={sizesPath(lang)}>{P.sizes}</Link>
      </div>
      <div className={s.note}>{fmt(P.note, v)}</div>
      <section className={`${s.block} ${s.grid2}`} style={{ marginTop: 28 }}>
        <div>
          <h2 className={s.h2}>{P.strengthsH}</h2>
          <ul>{m.strengths.map(x => <li key={x}>{glueTail(x)}</li>)}</ul>
          <h2 className={s.h2} style={{ marginTop: 18 }}>{P.limitsH}</h2>
          <ul>{m.limits.map(x => <li key={x}>{glueTail(x)}</li>)}</ul>
        </div>
        <div>
          <h2 className={s.h2}>{P.usesH}</h2>
          <ul>{m.uses.map(x => <li key={x}>{glueTail(x)}</li>)}</ul>
        </div>
      </section>
      {(good.length > 0 || bad.length > 0) && (
        <section className={s.block}>
          <h2 className={s.h2}>{P.mediaH}</h2>
          <p className={s.sub}>{glueTail(P.mediaSub)}</p>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead><tr><th>{T.colMedium}</th><th dir="ltr">{code}</th><th>{P.recOrder}</th><th>{T.colNote}</th></tr></thead>
              <tbody>
                {[...good.map(g => [g, true] as const), ...bad.map(g => [g, false] as const)].map(([g, ok]) => {
                  const md = T.media[g.media as keyof typeof T.media];
                  return (
                    <tr key={g.media}>
                      <td><b><Link href={mediaPath(lang, g.media as MediaKey)}>{md?.label}</Link></b></td>
                      <td><span className={`${s.tag} ${ok ? s.same : s.diff}`}>{ok ? P.recommended : P.avoid}</span></td>
                      <td dir="ltr">{g.best.join(' › ')}</td>
                      <td>{md?.note}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
      <section className={s.block}>
        <h2 className={s.h2}>{F.h}</h2>
        <dl className={s.faq}>{faq.map(([q, a]) => <div key={q}><dt>{q}</dt><dd>{a}</dd></div>)}</dl>
      </section>
      <VsLinks lang={lang} pairs={VS_PAIRS.filter(p => (p as readonly string[]).includes(code))} />
      <section className={s.block}>
        <h2 className={s.h2}>{P.others}</h2>
        <div className={s.chips}>
          {CODES.filter(c => c !== code).map(c => <Link key={c} href={hubPath(lang, 'materials', c)}>{c}</Link>)}
          <Link href={hubPath(lang, 'materials')}>{P.guide}</Link>
        </div>
      </section>
      <AskBox lang={lang} title={fmt(P.askTitle, v)} text={P.askText} ex={fmt(P.askEx, v)} />
    </Shell>
  );
}

/** 시장별 보강(lib/hub/boost.ts)의 본문 단락·FAQ — 홈 설계 가이드와 같은 모양 */
function BoostBlocks({ b }: { b?: PageBoost }) {
  return (
    <>
      {b?.sections?.map(sec => (
        <section className={s.block} key={sec.h} style={{ marginTop: 24 }}>
          <h2 className={s.h2}>{sec.h}</h2>
          {sec.p.map(x => <p key={x} style={{ fontSize: 16.5, lineHeight: 1.7, margin: '8px 0' }}>{x}</p>)}
        </section>
      ))}
      {b?.faq && (
        <section className={s.block}>
          <h2 className={s.h2}>FAQ</h2>
          {b.faq.map(([q, a]) => (
            <div key={q} style={{ margin: '14px 0' }}>
              <h3 style={{ fontSize: 18, margin: '0 0 4px' }}>{q}</h3>
              <p style={{ margin: 0, fontSize: 16, lineHeight: 1.7 }}>{a}</p>
            </div>
          ))}
        </section>
      )}
    </>
  );
}

export function FailureView({ lang }: { lang: Lang }) {
  const t = hubT(lang);
  const F = t.failure;
  const b = boostOf(lang, 'failure');
  const h1 = b?.h1 ?? F.h1;
  return (
    <Shell lang={lang} kind="failure" crumbs={[[t.guides, hubPath(lang, 'guides')], [t.nav.failure]]} ld={{ '@type': 'TechArticle', headline: h1 }} extraLd={b?.faq ? [boostFaqLd(b.faq)] : []}>
      <h1 className={s.h1} style={{ marginTop: 16 }}>{h1}<small>{glueTail(b?.h1sub ?? F.h1sub)}</small></h1>
      <p className={s.lead}>{glueTail(F.lead)}</p>
      <BoostBlocks b={b?.sections ? { sections: b.sections } : undefined} />
      <section className={s.block} style={{ marginTop: 24 }}>
        {F.modes.map((f, i) => (
          <article key={i} className={s.fig} style={{ marginBottom: 14 }}>
            <h2 className={s.h2} style={{ fontSize: 24 }}>{i + 1}. {f.name}</h2>
            <dl className={s.faq} style={{ margin: 0 }}>
              <div><dt>{F.symptomH}</dt><dd>{glueTail(f.symptom)}</dd></div>
              <div><dt>{F.causeH}</dt><dd>{glueTail(f.cause)}</dd></div>
              <div><dt>{F.fixH}</dt><dd>{glueTail(f.fix)}</dd></div>
            </dl>
          </article>
        ))}
      </section>
      <BoostBlocks b={b?.faq ? { faq: b.faq } : undefined} />
      <AskBox lang={lang} title={F.askTitle} text={F.askText} ex={F.askEx} />
    </Shell>
  );
}

/** 홈 설계 표에 싣는 단면 — AS568 · ISO 3601 · JIS B 2401 대표 선경 */
export const GROOVE_CS = [1.02, 1.27, 1.52, 1.78, 1.8, 1.9, 2.4, 2.62, 2.65, 3.1, 3.5, 3.53, 3.55, 5.3, 5.33, 5.7, 6.99, 7.0, 8.4];

export function GrooveView({ lang }: { lang: Lang }) {
  const t = hubT(lang);
  const G = t.groove;
  const apps: GrooveApp[] = ['static_radial', 'face', 'dynamic'];
  const b = boostOf(lang, 'groove');
  const h1 = b?.h1 ?? G.h1;
  return (
    <Shell lang={lang} kind="groove" crumbs={[[t.guides, hubPath(lang, 'guides')], [t.nav.groove]]} ld={{ '@type': 'TechArticle', headline: h1 }} extraLd={b?.faq ? [boostFaqLd(b.faq)] : []}>
      <h1 className={s.h1} style={{ marginTop: 16 }}>{h1}<small>{glueTail(b?.h1sub ?? G.h1sub)}</small></h1>
      <p className={s.lead}>{glueTail(G.lead)}</p>
      <div className={s.cta} style={{ marginTop: 16 }}><Link className={`${s.btn} ${s.primary}`} href={hubPath(lang, 'gcalc')}>{t.gcalc.h1} →</Link></div>
      {b?.sections?.map(sec => (
        <section className={s.block} key={sec.h} style={{ marginTop: 24 }}>
          <h2 className={s.h2}>{sec.h}</h2>
          {sec.p.map(x => <p key={x} style={{ fontSize: 16.5, lineHeight: 1.7, margin: '8px 0' }}>{glueTail(x)}</p>)}
        </section>
      ))}
      {apps.map(app => (
        <section className={s.block} key={app} style={{ marginTop: 24 }}>
          <h2 className={s.h2}>{G.apps[app]}</h2>
          <p className={s.sub}>{glueTail(G.tableSub)}</p>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead><tr><th>{G.colCs}</th><th>{G.colSqueeze}</th><th>{G.colDepth}</th><th>{G.colWidth}</th></tr></thead>
              <tbody>
                {GROOVE_CS.map(cs => {
                  const g = grooveDesign(cs, app);
                  return (
                    <tr key={cs}>
                      <td dir="ltr"><b>{cs.toFixed(2)}</b></td>
                      <td dir="ltr">{g.squeeze_pct} % ({g.squeeze_range_pct[0]}–{g.squeeze_range_pct[1]})</td>
                      <td dir="ltr">{g.depth_mm.toFixed(2)} ({g.depth_range_mm[0].toFixed(2)}–{g.depth_range_mm[1].toFixed(2)})</td>
                      <td dir="ltr">{g.width_mm.toFixed(1)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ))}
      <section className={s.block}>
        <h2 className={s.h2}>{G.notesH}</h2>
        <ul>{G.notes.map(x => <li key={x}>{glueTail(x)}</li>)}</ul>
      </section>
      {b?.faq && (
        <section className={s.block}>
          <h2 className={s.h2}>FAQ</h2>
          {b.faq.map(([q, a]) => (
            <div key={q} style={{ margin: '14px 0' }}>
              <h3 style={{ fontSize: 18, margin: '0 0 4px' }}>{q}</h3>
              <p style={{ margin: 0, fontSize: 16, lineHeight: 1.7 }}>{glueTail(a)}</p>
            </div>
          ))}
        </section>
      )}
      <AskBox lang={lang} title={G.askTitle} text={G.askText} ex={G.askEx} />
    </Shell>
  );
}

export function FinderView({ lang }: { lang: Lang }) {
  const t = hubT(lang);
  const F = t.finder;
  const rows = specPageRecords().map(r => ({ std: r.std, no: r.no, name: displayName(r), id: r.id_mm, w: r.w_mm, href: specPath(r, lang) }));
  return (
    <Shell lang={lang} kind="finder" crumbs={[[t.guides, hubPath(lang, 'guides')], [t.nav.finder]]} ld={{ '@type': 'WebApplication', name: F.h1, applicationCategory: 'EngineeringApplication', operatingSystem: 'Any' }}>
      <h1 className={s.h1} style={{ marginTop: 16 }}>{F.h1}<small>{glueTail(F.h1sub)}</small></h1>
      <p className={s.lead}>{glueTail(F.lead)}</p>
      <SizeFinder rows={rows} t={F} stdLabel={Object.fromEntries(SPEC_PAGE_STDS.map(x => [x, stdLabelOf(x, lang)]))} />
      <section className={s.block} style={{ marginTop: 28 }}>
        <h2 className={s.h2}>{F.howH}</h2>
        <ol>{F.how.map(x => <li key={x}>{glueTail(x)}</li>)}</ol>
      </section>
    </Shell>
  );
}

// ── 매체별 질문형 가이드 («Which O-ring material for steam?») ──
// 권장·비권장 재질은 MEDIA_GUIDE(lib/catalog/materials.ts), 매체 설명은 lib/hub materials.media, 문장 틀은 lib/hub mediaPage.
export const MEDIA_KEYS = MEDIA_GUIDE.map(g => g.media as MediaKey);

function mediaVars(lang: Lang, k: MediaKey) {
  const P = hubT(lang).mediaPage;
  const g = MEDIA_GUIDE.find(x => x.media === k)!;
  return { medium: P.names[k], first: g.best[0], best: g.best.join(P.sep), others: g.best.slice(1).join(P.sep), avoid: g.avoid.join(P.sep), moq: FACTS.moq };
}

/** 재질 비교 페이지 링크 — 색인이 잘 되는 매체·재질 페이지에서 비교 페이지로 길을 낸다 (11/30 진단: 비교 72쪽 전부 «구글이 모름») */
function VsLinks({ lang, pairs }: { lang: Lang; pairs: readonly (readonly [string, string])[] }) {
  if (!pairs.length) return null;
  const t = hubT(lang);
  return (
    <section className={s.block}>
      <h2 className={s.h2}>{t.vs.indexH}</h2>
      <div className={s.chips}>
        {pairs.map(p => <Link key={vsSlug(p)} href={hubPath(lang, 'vs', vsSlug(p))} dir="ltr">{fmt(t.vs.h1, { a: p[0], b: p[1] })}</Link>)}
      </div>
    </section>
  );
}

export function MediaLinks({ lang, except }: { lang: Lang; except?: MediaKey }) {
  const t = hubT(lang);
  return (
    <div className={s.chips}>
      {MEDIA_KEYS.filter(k => k !== except).map(k => <Link key={k} href={mediaPath(lang, k)}>{t.materials.media[k].label}</Link>)}
    </div>
  );
}

export function MediaView({ lang, k }: { lang: Lang; k: MediaKey }) {
  const t = hubT(lang);
  const P = t.mediaPage;
  const M = t.materials;
  const g = MEDIA_GUIDE.find(x => x.media === k)!;
  const v = mediaVars(lang, k);
  const md = M.media[k];
  const short = [fmt(P.answer, v), g.best.length > 1 ? fmt(P.also, v) : '', g.avoid.length ? fmt(P.avoid, v) : ''].filter(Boolean).join(' ');
  const faq: [string, string][] = [
    [fmt(P.q1, v), `${short} ${md.note}`],
    ...(g.avoid.length ? [[fmt(P.q2, v), `${fmt(P.avoid, v)} ${md.note}`] as [string, string]] : []),
    [fmt(P.q3, v), fmt(P.a3, v)],
  ];
  const rows = [...g.best.map(c => [c, true] as const), ...g.avoid.map(c => [c, false] as const)];
  const h1 = boostOf(lang, 'media', MEDIA_SLUG[k])?.h1 ?? fmt(P.h1, v);
  const faqLd = { '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) };
  return (
    <Shell lang={lang} kind="media" code={MEDIA_SLUG[k]} crumbs={[[t.guides, hubPath(lang, 'guides')], [t.nav.materials, hubPath(lang, 'materials')], [md.label]]}
      ld={{ '@type': 'TechArticle', headline: h1, about: md.label }} extraLd={[faqLd]}>
      <div className={s.eyebrow} style={{ marginTop: 18 }}>{P.eyebrow}</div>
      <h1 className={s.h1}>{h1}</h1>
      <p className={s.lead}>{glueTail(short)}</p>
      <div className={s.cta}>
        <a className={`${s.btn} ${s.primary}`} href={`${pathFor(lang)}?q=${encodeURIComponent(`${g.best[0]} O-ring `)}#ask`}>{fmt(P.quote, v)}</a>
        <Link className={`${s.btn} ${s.secondary}`} href={sizesPath(lang)}>{M.page.sizes}</Link>
      </div>
      <section className={s.block} style={{ marginTop: 28 }}>
        <h2 className={s.h2}>{P.noteH}</h2>
        <p>{glueTail(md.note)}</p>
      </section>
      <section className={s.block}>
        <h2 className={s.h2}>{P.compareH}</h2>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th>{M.colCompound}</th><th>{md.label}</th><th>{M.colTemp}</th><th>{M.colBest}</th></tr></thead>
            <tbody>
              {rows.map(([c, ok]) => {
                const m = M.items[c as keyof typeof M.items];
                return (
                  <tr key={c}>
                    <td dir="ltr"><Link href={hubPath(lang, 'materials', c)}>{c}</Link></td>
                    <td><span className={`${s.tag} ${ok ? s.same : s.diff}`}>{ok ? M.page.recommended : M.page.avoid}</span></td>
                    <td>{m.temp}</td>
                    <td>{m.summary}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      <section className={s.block}>
        <h2 className={s.h2}>{P.faqH}</h2>
        <dl className={s.faq}>
          {faq.map(([q, a]) => <div key={q}><dt>{q}</dt><dd>{glueTail(a)}</dd></div>)}
        </dl>
      </section>
      <VsLinks lang={lang} pairs={VS_PAIRS.filter(p => p.some(c => (g.best as readonly string[]).includes(c)))} />
      <section className={s.block}>
        <h2 className={s.h2}>{P.othersH}</h2>
        <MediaLinks lang={lang} except={k} />
      </section>
      <AskBox lang={lang} title={M.askTitle} text={M.askText} ex={M.askEx} />
    </Shell>
  );
}

// ── 규격 환산 비교 («AS568 vs ISO 3601 vs JIS B 2401») — 숫자는 전부 카탈로그(lib/catalog)에서 계산 ──
const CONVERT_EXAMPLES = ['AS568-010', 'AS568-110', 'AS568-214', 'AS568-325', 'AS568-425'];
const CONVERT_STDS = ['AS568', 'ISO 3601', 'JIS B2401', 'S series', 'Metric'] as const;
const mm = (x: number) => (Math.round(x * 100) / 100).toString();
const signed = (x: number) => `${x >= 0 ? '+' : '−'}${Math.abs(Math.round(x * 100) / 100).toFixed(2)}`;
const nearest = (vals: number[], x: number) => vals.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a));

function convertData() {
  const by = (std: string) => CATALOG.filter(r => r.std === std);
  const glance = CONVERT_STDS.map(std => {
    const rs = by(std);
    const cs = [...new Set(rs.map(r => r.w_mm))].sort((a, b) => a - b);
    const ids = rs.map(r => r.id_mm);
    return { std, ex: displayName(rs.find(r => r.std === std && (std !== 'AS568' || r.no === '214')) ?? rs[0]), count: rs.length, cs, idMin: Math.min(...ids), idMax: Math.max(...ids) };
  });
  const as = by('AS568');
  const isoCs = [...new Set(by('ISO 3601').map(r => r.w_mm))];
  const jisCs = [...new Set(by('JIS B2401').map(r => r.w_mm))];
  // AS568의 주요 두께(규격 10개 이상)만
  const counts = as.reduce<Record<string, number>>((m, r) => ((m[r.w_mm] = (m[r.w_mm] ?? 0) + 1), m), {});
  const csRows = Object.entries(counts).filter(([, n]) => n >= 10).map(([w]) => Number(w)).sort((a, b) => a - b).map(w => {
    const i = nearest(isoCs, w);
    const j = nearest(jisCs, w);
    return { as: w, iso: i, isoD: i - w, jis: j, jisD: j - w };
  });
  const examples = CONVERT_EXAMPLES.map(k => CATALOG.find(r => r.key === k)).filter((r): r is NonNullable<typeof r> => !!r).map(r => ({ r, xs: crossReference(r) }));
  const ex214 = CATALOG.find(r => r.key === 'AS568-214')!;
  // AS568 두께 인치 ↔ mm — 카탈로그의 모든 AS568 두께, 규격 번호 범위(계열별)
  const inchRows = [...new Set(as.map(r => r.w_mm))].sort((a, b) => a - b).map(w => {
    const nos = as.filter(r => r.w_mm === w).map(r => r.no).sort();
    return { w, inch: (w / 25.4).toFixed(3), first: nos[0], last: nos[nos.length - 1], count: nos.length };
  });
  return { glance, csRows, inchRows, examples, faqAs: ex214.w_mm, faqIso: nearest(isoCs, ex214.w_mm) };
}

export function ConvertView({ lang }: { lang: Lang }) {
  const t = hubT(lang);
  const C = t.convert;
  const d = convertData();
  const v = { as: mm(d.faqAs), iso: mm(d.faqIso), count: CATALOG_COUNT.toLocaleString('en-US'), n: FACTS.materialCount, moq: FACTS.moq };
  const faq: [string, string][] = [[C.q1, fmt(C.a1, v)], [C.q2, C.a2], [C.q3, fmt(C.a3, v)]];
  const faqLd = { '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) };
  return (
    <Shell lang={lang} kind="convert" crumbs={[[t.guides, hubPath(lang, 'guides')], [C.nav]]} ld={{ '@type': 'TechArticle', headline: C.h1 }} extraLd={[faqLd]}>
      <h1 className={s.h1} style={{ marginTop: 16 }}>{C.h1}</h1>
      <p className={s.lead}>{glueTail(C.lead)}</p>
      <div className={s.cta} style={{ marginTop: 16 }}>
        <Link className={`${s.btn} ${s.primary}`} href={hubPath(lang, 'finder')}>{C.finderCta}</Link>
        <Link className={`${s.btn} ${s.secondary}`} href={sizesPath(lang)}>{SITE_SIZES(lang)}</Link>
      </div>
      <section className={s.block} style={{ marginTop: 28 }}>
        <h2 className={s.h2}>{C.glanceH}</h2>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th>{C.colStd}</th><th>{C.colEx}</th><th>{C.colCount}</th><th>{C.colCs}</th><th>{C.colId}</th></tr></thead>
            <tbody>
              {d.glance.map(g => (
                <tr key={g.std}>
                  <td><Link href={sizesPath(lang, g.std)}>{stdLabelOf(g.std, lang)}</Link></td>
                  <td dir="ltr">{g.ex}</td>
                  <td dir="ltr">{g.count}</td>
                  <td dir="ltr">{g.cs.map(mm).join(' · ')}</td>
                  <td dir="ltr">{mm(g.idMin)} – {mm(g.idMax)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className={s.block}>
        <h2 className={s.h2}>{C.csH}</h2>
        <p className={s.sub}>{glueTail(C.csSub)}</p>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th>AS568</th><th>ISO 3601</th><th>JIS B 2401</th></tr></thead>
            <tbody>
              {d.csRows.map(r => (
                <tr key={r.as}>
                  <td dir="ltr"><b>{mm(r.as)}</b></td>
                  <td dir="ltr">{mm(r.iso)} <span className={s.sub}>({signed(r.isoD)})</span></td>
                  <td dir="ltr">{mm(r.jis)} <span className={s.sub}>({signed(r.jisD)})</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className={s.block}>
        <h2 className={s.h2}>{INCH_T[lang].h}</h2>
        <p className={s.sub}>{INCH_T[lang].sub}</p>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th>in</th><th>mm</th><th>{INCH_T[lang].dash}</th><th>{INCH_T[lang].count}</th></tr></thead>
            <tbody>
              {d.inchRows.map(r => (
                <tr key={r.w}>
                  <td dir="ltr"><b>{r.inch}</b></td>
                  <td dir="ltr">{mm(r.w)}</td>
                  <td dir="ltr">AS568-{r.first}{r.last !== r.first ? ` … -${r.last}` : ''}</td>
                  <td dir="ltr">{r.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className={s.block}>
        <h2 className={s.h2}>{C.exH}</h2>
        <p className={s.sub}>{glueTail(C.exSub)}</p>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th>{C.colSize}</th><th>{C.colDims}</th><th>{C.colEquiv}</th></tr></thead>
            <tbody>
              {d.examples.map(({ r, xs }) => (
                <tr key={r.key}>
                  <td dir="ltr" style={{ whiteSpace: 'nowrap' }}><Link href={specPath(r, lang)}>{displayName(r)}</Link></td>
                  <td dir="ltr" style={{ whiteSpace: 'nowrap' }}>{mm(r.id_mm)} × {mm(r.w_mm)}</td>
                  <td dir="ltr">
                    {xs.length === 0 ? C.none : xs.map(x => (
                      <div key={x.key} style={{ whiteSpace: 'nowrap' }}><Link href={specPath(x, lang)}>{x.std === 'S series' ? x.no : displayName(x)}</Link> ({mm(x.id_mm)} × {mm(x.w_mm)})</div>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className={s.block}>
        <h2 className={s.h2}>{C.stepsH}</h2>
        <ol>{C.steps.map(x => <li key={x}>{glueTail(x)}</li>)}</ol>
      </section>
      <section className={s.block}>
        <h2 className={s.h2}>{C.faqH}</h2>
        <dl className={s.faq}>
          {faq.map(([q, a]) => <div key={q}><dt>{q}</dt><dd>{glueTail(a)}</dd></div>)}
        </dl>
      </section>
    </Shell>
  );
}

// ── 용어집 — 용어마다 더 자세한 가이드로 연결 (정의에는 수치를 쓰지 않는다) ──
const GLOSSARY_LINKS: Record<GlossaryKey, HubKind> = {
  squeeze: 'groove', gland_fill: 'groove', stretch: 'groove', cross_section: 'convert', inside_diameter: 'finder',
  durometer: 'materials', compression_set: 'failure', extrusion: 'failure', rgd: 'failure', swell: 'materials',
  dash_number: 'convert', static_dynamic: 'groove', backup_ring: 'groove', compound: 'materials',
};
export const GLOSSARY_KEYS = Object.keys(GLOSSARY_LINKS) as GlossaryKey[];
const navName = (t: ReturnType<typeof hubT>, k: HubKind) =>
  k === 'convert' ? t.convert.nav : k === 'glossary' ? t.glossary.nav : k === 'gcalc' ? t.gcalc.nav : t.nav[k as 'materials'];

export function GlossaryView({ lang }: { lang: Lang }) {
  const t = hubT(lang);
  const G = t.glossary;
  const url = abs(hubPath(lang, 'glossary'));
  const ld = {
    '@type': 'DefinedTermSet', name: G.h1,
    hasDefinedTerm: GLOSSARY_KEYS.map(k => ({ '@type': 'DefinedTerm', '@id': `${url}#${k}`, name: G.terms[k].term, description: G.terms[k].def, inDefinedTermSet: url })),
  };
  return (
    <Shell lang={lang} kind="glossary" crumbs={[[t.guides, hubPath(lang, 'guides')], [G.nav]]} ld={ld}>
      <h1 className={s.h1} style={{ marginTop: 16 }}>{G.h1}</h1>
      <p className={s.lead}>{glueTail(G.lead)}</p>
      <div className={s.chips} style={{ margin: '18px 0 8px' }}>
        {GLOSSARY_KEYS.map(k => <a key={k} href={`#${k}`}>{G.terms[k].term}</a>)}
      </div>
      <section className={s.block}>
        <dl className={s.faq}>
          {GLOSSARY_KEYS.map(k => (
            <div key={k} id={k} style={{ scrollMarginTop: 90 }}>
              <dt>{G.terms[k].term}</dt>
              <dd>{G.terms[k].def} <Link href={hubPath(lang, GLOSSARY_LINKS[k])}>{G.more}: {navName(t, GLOSSARY_LINKS[k])} →</Link></dd>
            </div>
          ))}
        </dl>
      </section>
      <AskBox lang={lang} title={t.materials.askTitle} text={t.materials.askText} ex={t.materials.askEx} />
    </Shell>
  );
}

// ── 오링 홈 계산기 — 계산은 lib/calc grooveDesign (홈 설계 가이드 표와 같은 규칙) ──
export function GcalcView({ lang }: { lang: Lang }) {
  const t = hubT(lang);
  const C = t.gcalc;
  const G = t.groove;
  const F = t.finder;
  return (
    <Shell lang={lang} kind="gcalc" crumbs={[[t.guides, hubPath(lang, 'guides')], [C.nav]]} ld={{ '@type': 'WebApplication', name: C.h1, applicationCategory: 'EngineeringApplication', operatingSystem: 'Any' }}>
      <h1 className={s.h1} style={{ marginTop: 16 }}>{C.h1}<small>{glueTail(C.h1sub)}</small></h1>
      <p className={s.lead}>{glueTail(C.lead)}</p>
      <GrooveCalc t={{ csLabel: F.csLabel, idLabel: C.idLabel, unit: F.unit, mm: F.mm, inch: F.inch, appLabel: C.appLabel, apps: G.apps, resultsH: C.resultsH,
        colSqueeze: G.colSqueeze, colDepth: G.colDepth, colWidth: G.colWidth, fill: C.fill, grooveDia: C.grooveDia, grooveDiaNote: C.grooveDiaNote, invalid: C.invalid }} />
      <section className={s.block} style={{ marginTop: 28 }}>
        <h2 className={s.h2}>{G.notesH}</h2>
        <ul>{G.notes.map(x => <li key={x}>{glueTail(x)}</li>)}</ul>
        <p><Link href={hubPath(lang, 'groove')}>{G.h1} →</Link></p>
      </section>
      <AskBox lang={lang} title={G.askTitle} text={G.askText} ex={G.askEx} />
    </Shell>
  );
}

// ── 재질×매체 호환표 (/guides/compatibility) — 칸은 MEDIA_GUIDE의 best(순서)·avoid 그대로, 새 등급·숫자를 만들지 않는다 ──
/** 표 머리칸용 — 문장 속 소문자 매체 이름(steam)을 첫 글자만 대문자로 (대소문자 없는 언어는 그대로) */
const cap = (x: string, lang: Lang) => x.charAt(0).toLocaleUpperCase(LANG_META[lang].htmlLang) + x.slice(1);

export function CompatView({ lang }: { lang: Lang }) {
  const t = hubT(lang);
  const C = t.compat;
  const v = { m: MEDIA_GUIDE.length, n: FACTS.materialCount, moq: FACTS.moq };
  const faq: [string, string][] = [[C.q1, C.a1], [C.q2, fmt(C.a2, v)]];
  const ld = { '@type': 'WebPage', name: C.h1, description: fmt(C.metaDesc, v) };
  return (
    <Shell lang={lang} kind="compat" crumbs={[[t.guides, hubPath(lang, 'guides')], [C.nav]]} ld={ld} extraLd={[boostFaqLd(faq)]}>
      <h1 className={s.h1} style={{ marginTop: 16 }}>{C.h1}<PrintButton label={C.print} /></h1>
      <p className={s.lead}>{glueTail(fmt(C.lead, v))}</p>
      <section className={s.block} style={{ marginTop: 20 }}>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr><th>{C.colMedium}</th>{CODES.map(c => <th key={c} dir="ltr" style={{ textAlign: 'center' }}><Link href={hubPath(lang, 'materials', c)}>{c}</Link></th>)}</tr>
            </thead>
            <tbody>
              {MEDIA_GUIDE.map(g => {
                const k = g.media as MediaKey;
                return (
                  <tr key={k}>
                    <td><b><Link href={mediaPath(lang, k)}>{cap(t.mediaPage.names[k], lang)}</Link></b></td>
                    {CODES.map(c => {
                      const rank = (g.best as readonly string[]).indexOf(c);
                      const bad = (g.avoid as readonly string[]).includes(c);
                      const label = rank >= 0 ? `${C.best} ${rank + 1}` : bad ? C.avoid : C.none;
                      return (
                        <td key={c} title={label} aria-label={label} style={{ textAlign: 'center', whiteSpace: 'nowrap', fontWeight: rank === 0 ? 700 : 400, color: bad ? '#b42318' : rank >= 0 ? '#22663d' : '#8a909c' }}>
                          {rank >= 0 ? `● ${rank + 1}` : bad ? '✕' : ''}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      <section className={s.block}>
        <h2 className={s.h2}>{C.legendH}</h2>
        <p className={s.sub}>{glueTail(C.legend)}</p>
      </section>
      <section className={s.block}>
        <h2 className={s.h2}>{t.mediaPage.faqH}</h2>
        <dl className={s.faq}>{faq.map(([q, a]) => <div key={q}><dt>{q}</dt><dd>{glueTail(a)}</dd></div>)}</dl>
      </section>
      <AskBox lang={lang} title={t.materials.askTitle} text={t.materials.askText} ex={t.materials.askEx} />
    </Shell>
  );
}

// ── 오링 치수 재는 법 (/guides/measure) — 계산 예는 카탈로그 AS568-214(내경·두께)에서, 외경 = 내경 + 2 × 두께 ──
export function MeasureView({ lang }: { lang: Lang }) {
  const t = hubT(lang);
  const M = t.measure;
  const rec = CATALOG.find(r => r.key === 'AS568-214')!;
  const nf = (n: number) => new Intl.NumberFormat(LANG_META[lang].htmlLang, { maximumFractionDigits: 2 }).format(n);
  const ex = fmt(M.example, { key: displayName(rec), id: nf(rec.id_mm), cs: nf(rec.w_mm), od: nf(Math.round((rec.id_mm + 2 * rec.w_mm) * 100) / 100) });
  const faq: [string, string][] = [[M.q1, M.a1], [M.q2, fmt(M.a2, { moq: FACTS.moq })]];
  const ld = { '@type': 'HowTo', name: M.h1, description: M.lead, tool: [{ '@type': 'HowToTool', name: M.tools }], step: M.steps.map((x, i) => ({ '@type': 'HowToStep', position: i + 1, text: x })) };
  return (
    <Shell lang={lang} kind="measure" crumbs={[[t.guides, hubPath(lang, 'guides')], [M.nav]]} ld={ld} extraLd={[boostFaqLd(faq)]}>
      <h1 className={s.h1} style={{ marginTop: 16 }}>{M.h1}</h1>
      <p className={s.lead}>{glueTail(M.lead)}</p>
      <section className={s.block} style={{ marginTop: 20 }}>
        <h2 className={s.h2}>{M.toolsH}</h2>
        <p className={s.sub}>{glueTail(M.tools)}</p>
      </section>
      <section className={s.block}>
        <h2 className={s.h2}>{M.stepsH}</h2>
        <ol style={{ lineHeight: 1.7, paddingInlineStart: 22 }}>{M.steps.map(x => <li key={x}>{glueTail(x)}</li>)}</ol>
        <p><Link href={hubPath(lang, 'finder')}><b>{M.finder} →</b></Link></p>
      </section>
      <section className={s.block}>
        <h2 className={s.h2}>{M.exampleH}</h2>
        <p className={s.sub}>{glueTail(ex)}</p>
      </section>
      <section className={s.block}>
        <h2 className={s.h2}>{M.tipsH}</h2>
        <ul style={{ lineHeight: 1.7, paddingInlineStart: 22 }}>{M.tips.map(x => <li key={x}>{glueTail(x)}</li>)}</ul>
      </section>
      <section className={s.block}>
        <h2 className={s.h2}>{t.mediaPage.faqH}</h2>
        <dl className={s.faq}>{faq.map(([q, a]) => <div key={q}><dt>{q}</dt><dd>{glueTail(a)}</dd></div>)}</dl>
      </section>
      <AskBox lang={lang} title={t.materials.askTitle} text={t.materials.askText} ex={t.materials.askEx} />
    </Shell>
  );
}

// ── 재질 맞비교 (/guides/vs/<a>-vs-<b>) — 온도·장점·한계·용도는 lib/hub materials, 매체 적합은 MEDIA_GUIDE에서만 (새 숫자 없음) ──
export function VsView({ lang, slug }: { lang: Lang; slug: string }) {
  const t = hubT(lang);
  const V = t.vs;
  const [a, b] = vsPairOf(slug)!;
  const ma = t.materials.items[a as keyof typeof t.materials.items];
  const mb = t.materials.items[b as keyof typeof t.materials.items];
  const name = (k: MediaKey) => t.mediaPage.names[k];
  const rank = (g: (typeof MEDIA_GUIDE)[number], c: string) => (g.best as readonly string[]).indexOf(c);
  const bad = (g: (typeof MEDIA_GUIDE)[number], c: string) => (g.avoid as readonly string[]).includes(c);
  const only = (x: string, y: string) => MEDIA_GUIDE.filter(g => rank(g, x) >= 0 && (rank(g, y) < 0 || bad(g, y))).map(g => g.media as MediaKey);
  const avoidB = MEDIA_GUIDE.filter(g => bad(g, b)).map(g => name(g.media as MediaKey));
  const v = { a, b, ta: ma.temp, tb: mb.temp, list: avoidB.join(t.mediaPage.sep) };
  const faq: [string, string][] = [[fmt(V.faqQ, v), fmt(avoidB.length ? V.faqAvoid : V.faqNoAvoid, v)]];
  const cell = (g: (typeof MEDIA_GUIDE)[number], c: string) => {
    const r = rank(g, c);
    return r >= 0 ? <span style={{ color: '#22663d', fontWeight: r === 0 ? 700 : 400 }}>● {r + 1}</span> : bad(g, c) ? <span style={{ color: '#b42318' }}>✕ {t.compat.avoid}</span> : <span style={{ color: '#8a909c' }}>—</span>;
  };
  const list = (xs: string[]) => <ul style={{ margin: 0, paddingInlineStart: 18 }}>{xs.map(x => <li key={x}>{glueTail(x)}</li>)}</ul>;
  const ld = { '@type': 'TechArticle', headline: fmt(V.h1, v), about: [ma.name, mb.name] };
  return (
    <Shell lang={lang} kind="vs" code={slug} crumbs={[[t.guides, hubPath(lang, 'guides')], [`${a} vs ${b}`]]} ld={ld} extraLd={[boostFaqLd(faq)]}>
      <h1 className={s.h1} style={{ marginTop: 16 }}>{fmt(V.h1, v)}</h1>
      <p className={s.lead}>{glueTail(V.lead)}</p>
      <section className={s.block} style={{ marginTop: 20 }}>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th></th><th dir="ltr"><Link href={hubPath(lang, 'materials', a)}>{a}</Link></th><th dir="ltr"><Link href={hubPath(lang, 'materials', b)}>{b}</Link></th></tr></thead>
            <tbody>
              <tr><td><b>{t.materials.colCompound}</b></td><td>{ma.name}</td><td>{mb.name}</td></tr>
              <tr><td><b>{V.rowTemp}</b></td><td>{ma.temp}</td><td>{mb.temp}</td></tr>
              <tr><td><b>{V.rowStrengths}</b></td><td>{list(ma.strengths)}</td><td>{list(mb.strengths)}</td></tr>
              <tr><td><b>{V.rowLimits}</b></td><td>{list(ma.limits)}</td><td>{list(mb.limits)}</td></tr>
              <tr><td><b>{V.rowUses}</b></td><td>{list(ma.uses)}</td><td>{list(mb.uses)}</td></tr>
            </tbody>
          </table>
        </div>
      </section>
      <section className={s.block}>
        <h2 className={s.h2}>{V.mediaH}</h2>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th>{t.compat.colMedium}</th><th dir="ltr">{a}</th><th dir="ltr">{b}</th></tr></thead>
            <tbody>{MEDIA_GUIDE.map(g => <tr key={g.media}><td><Link href={mediaPath(lang, g.media as MediaKey)}>{cap(name(g.media as MediaKey), lang)}</Link></td><td>{cell(g, a)}</td><td>{cell(g, b)}</td></tr>)}</tbody>
          </table>
        </div>
      </section>
      <section className={s.block}>
        {[a, b].map(x => {
          const ms = only(x, x === a ? b : a);
          return (
            <div key={x} style={{ marginBottom: 12 }}>
              <h3 style={{ fontSize: 17, margin: '0 0 4px' }}>{fmt(V.pick, { x })}</h3>
              <p className={s.sub} style={{ margin: 0 }}>{ms.length ? ms.map(name).join(t.mediaPage.sep) : fmt(V.pickNone, { x })}</p>
            </div>
          );
        })}
        <p style={{ marginTop: 8 }}><Link href={hubPath(lang, 'compat')}><b>{t.compat.nav} →</b></Link></p>
      </section>
      <section className={s.block}>
        <h2 className={s.h2}>{t.mediaPage.faqH}</h2>
        <dl className={s.faq}>{faq.map(([q, x]) => <div key={q}><dt>{q}</dt><dd>{glueTail(x)}</dd></div>)}</dl>
      </section>
      <AskBox lang={lang} title={t.materials.askTitle} text={t.materials.askText} ex={t.materials.askEx} />
    </Shell>
  );
}

// ── 주문 방법 (/guides/ordering) — 회사·주문 조건을 한 장에. 숫자·조건은 FACTS·카탈로그에서만, 가격·납기·재고는 없음 (lib/orderI18n.ts) ──
function orderVars() {
  return {
    n: FACTS.materialCount, moq: FACTS.moq, count: CATALOG_COUNT.toLocaleString('en-US'), parent: FACTS.parent,
    incoterm: FACTS.incoterm, days: FACTS.defectDays, email: FACTS.email, start: FACTS.bizStart, end: FACTS.bizEnd,
  };
}

export function OrderView({ lang }: { lang: Lang }) {
  const t = hubT(lang);
  const o = ORDER_T[lang];
  const v = orderVars();
  const faq = o.faq.map(([q, a]) => [fmt(q, v), fmt(a, v)] as [string, string]);
  const org = {
    '@type': 'Organization', '@id': `${SITE_URL}/#org`, name: FACTS.brand, url: SITE_URL, parentOrganization: { '@type': 'Organization', name: FACTS.parent },
    ...(FACTS.email ? { email: FACTS.email } : {}),
  };
  return (
    <Shell lang={lang} kind="order" crumbs={[[t.guides, hubPath(lang, 'guides')], [o.nav]]}
      ld={{ '@type': 'WebPage', name: o.h1, about: { '@id': `${SITE_URL}/#org` } }} extraLd={[boostFaqLd(faq), org]}>
      <h1 className={s.h1} style={{ marginTop: 16 }}>{o.h1}</h1>
      <p className={s.lead}>{glueTail(fmt(o.lead, v))}</p>
      <div className={s.cta}>
        <a className={`${s.btn} ${s.primary}`} href={homeAnchor(lang, '#ask')}>{o.cta}</a>
        <Link className={`${s.btn} ${s.secondary}`} href={sizesPath(lang)}>{SITE_SIZES(lang)}</Link>
      </div>
      <section className={s.block} style={{ marginTop: 28 }}>
        <h2 className={s.h2}>{o.stepsH}</h2>
        <ol>
          {o.steps.map(([h, p]) => <li key={h} style={{ marginBottom: 10 }}><b>{h}</b> — {fmt(p, v)}</li>)}
        </ol>
      </section>
      <section className={s.block}>
        <h2 className={s.h2}>{o.returnsH}</h2>
        <ul>{o.returns.map(r => <li key={r}>{glueTail(fmt(r, v))}</li>)}</ul>
      </section>
      <section className={s.block}>
        <h2 className={s.h2}>{o.contactH}</h2>
        <p>{fmt(o.contact, v)} {o.reply}</p>
      </section>
      <section className={s.block}>
        <h2 className={s.h2}>{o.faqH}</h2>
        <dl className={s.faq}>{faq.map(([q, a]) => <div key={q}><dt>{q}</dt><dd>{glueTail(a)}</dd></div>)}</dl>
      </section>
      <AskBox lang={lang} title={t.materials.askTitle} text={t.materials.askText} ex={t.materials.askEx} />
    </Shell>
  );
}
