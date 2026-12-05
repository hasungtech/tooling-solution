import { OG_IMAGES } from '@/app/meta';
// 규격 페이지 화면 — 영어(/o-ring/...)와 다른 언어(/<lang>/o-ring/...)가 같은 화면을 쓴다.
// 숫자는 lib/specPage.ts(카탈로그·계산), 문구는 lib/specI18n.ts. 가격·납기·재고·금형 정보는 넣지 않는다.

import { glueTail } from '@/lib/glueTail';
import type { Metadata } from 'next';
import Link from 'next/link';
import type { SpecRecord } from '@/lib/catalog/types';
import { FACTS } from '@/lib/facts';
import { LANGS, type Lang } from '@/lib/i18n';
import { SPEC_T } from '@/lib/specI18n';
import { crossReference } from '@/lib/catalog/search';
import { CHART_STDS, SPEC_PAGE_STDS, chartPath, stdShortOf, displayName, sizesPath, specPageRecords, specPath, specView, stdAnchor } from '@/lib/specPage';
import { CHART_T } from '@/lib/chartI18n';
import { fmt } from '@/lib/hub';
import { LANG_META, SITE_URL, pathFor } from '@/app/site';
import { Foot, Top, homeAnchor } from './Chrome';
import s from './spec.module.css';
import { PrintButton } from './PrintButton';
import { DASH_T } from '@/lib/dashI18n';
import { hubT } from '@/lib/hub';
import { VS_PAIRS, hubPath, vsSlug } from '@/lib/hubPaths';
import { AddToInquiry } from './AddToInquiry';

const abs = (p: string) => `${SITE_URL}${p}`;

function alternates(pathOf: (l: Lang) => string, lang: Lang) {
  return {
    canonical: pathOf(lang),
    languages: { ...Object.fromEntries(LANGS.map(l => [LANG_META[l].hreflang, abs(pathOf(l))])), 'x-default': abs(pathOf('en')) },
  };
}

export function specMetadata(rec: SpecRecord, lang: Lang): Metadata {
  const t = SPEC_T[lang];
  const v = specView(rec, lang);
  let title = t.metaTitle(v.name, v.id, v.cs);
  let description = t.metaDesc(v.name, v.id, v.cs, FACTS.materialCount, FACTS.moq);
  // 영어 AS568 — 인치 규격이라 미국 구매·정비 담당자는 인치 치수를 본다. «as568-019» 4~10위·클릭 0 (2026-11-30 서치콘솔 기회 표)
  // 인치 값은 카탈로그 mm ÷ 25.4 (specView)
  if (lang === 'en' && rec.std === 'AS568') {
    title = `${v.name} O-Ring Size: ${v.idIn} × ${v.csIn} in (${v.id} × ${v.cs} mm)`;
    description = `${v.name} O-ring dimensions: ID ${v.idIn} in × CS ${v.csIn} in (${v.id} × ${v.cs} mm), OD ${v.odIn} in. All compounds made in-house in Korea, NBR to FFKM, from ${FACTS.moq} piece — request a quote.`;
  } else if ((rec.std === 'ISO 3601' || rec.std === 'Metric') && lang !== 'de') {
    // 치수로 찾는 사람은 «650x7»·«90x3.5»처럼 0을 뺀 짧은 꼴로 친다 (서치콘솔 «650x7» 7위·«100/3.55» 10.7위, 2026-12-03). 독일어는 이미 «650 × 7»
    const short = `${Number(rec.id_mm)}x${Number(rec.w_mm)}`;
    const withShort = `${title} (${short})`;
    if (!title.includes(short) && withShort.length <= 70) title = withShort;
  } else if (rec.std === 'AS568') {
    // 다른 언어도 AS568은 인치 규격 — 제목 끝에 인치 치수 (70자 넘으면 생략)
    const withIn = `${title} (${v.idIn} × ${v.csIn} in)`;
    if (withIn.length <= 70) title = withIn;
  }
  // 영어 — 미터 규격을 찾는 사람이 «… mm o-ring AS568 equivalent»로 검색한다 (2026-11-29 서치콘솔). 가장 가까운 AS568을 설명에
  if (lang === 'en' && rec.std !== 'AS568') {
    const as = crossReference(rec).find(x => x.std === 'AS568');
    const extra = as ? ` AS568 equivalent: AS568-${as.no}.` : '';
    if (extra && description.length + extra.length <= 200) description += extra;
  }
  return {
    title,
    description,
    alternates: alternates(l => specPath(rec, l), lang),
    openGraph: { type: 'website', siteName: FACTS.brand, title, description, url: abs(specPath(rec, lang)), locale: LANG_META[lang].ogLocale, images: OG_IMAGES },
    twitter: { card: 'summary_large_image', title, description, images: ['/twitter-image.png'] },
  };
}

export function sizesMetadata(lang: Lang): Metadata {
  const t = SPEC_T[lang];
  const description = t.index.lead(FACTS.materialCount, FACTS.moq);
  return {
    title: t.index.title,
    description,
    alternates: alternates(l => sizesPath(l), lang),
    openGraph: { type: 'website', siteName: FACTS.brand, title: t.index.title, description, url: abs(sizesPath(lang)), locale: LANG_META[lang].ogLocale, images: OG_IMAGES },
  };
}

const ldScript = (data: unknown) => (
  <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />
);

export function SpecPageView({ rec, lang }: { rec: SpecRecord; lang: Lang }) {
  const t = SPEC_T[lang];
  const v = specView(rec, lang);
  const m = LANG_META[lang];
  const url = abs(specPath(rec, lang));
  // 빵부스러기의 규격 단계 — 치수표 페이지가 있는 규격(AS568·ISO 3601·JIS)은 그 페이지로 (2026-12-02)
  const stdHref = (CHART_STDS as readonly string[]).includes(rec.std) ? chartPath(rec.std, lang) : sizesPath(lang, rec.std);

  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Product',
        '@id': `${url}#product`,
        name: `${v.name} O-ring`,
        sku: v.name,
        url,
        inLanguage: m.htmlLang,
        description: `${v.name} O-ring, inside diameter ${v.id} mm, cross-section ${v.cs} mm (${v.stdLabel}).`,
        brand: { '@type': 'Brand', name: FACTS.brand },
        manufacturer: { '@id': `${SITE_URL}/#org` },
        category: 'O-rings',
        material: v.compounds.map(c => c.code).join(', '),
        additionalProperty: [
          { '@type': 'PropertyValue', name: 'Standard', value: v.stdLabel },
          { '@type': 'PropertyValue', name: 'Inside diameter', value: Number(v.id), unitCode: 'MMT' },
          { '@type': 'PropertyValue', name: 'Cross-section', value: Number(v.cs), unitCode: 'MMT' },
          { '@type': 'PropertyValue', name: 'Outside diameter', value: Number(v.od), unitCode: 'MMT' },
        ],
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: t.home, item: abs(pathFor(lang)) },
          { '@type': 'ListItem', position: 2, name: t.sizes, item: abs(sizesPath(lang)) },
          { '@type': 'ListItem', position: 3, name: v.stdShort, item: abs(stdHref) },
          { '@type': 'ListItem', position: 4, name: v.name, item: url },
        ],
      },
    ],
  };

  return (
    <div className={s.page} lang={m.htmlLang} dir={m.dir}>
      {ldScript(ld)}
      <Top lang={lang} at="sizes" altHref={l => specPath(rec, l)} />
      <main className={s.wrap}>
        <div className={s.crumb}>
          <Link href={pathFor(lang)}><bdi>{t.home}</bdi></Link><span className={s.sep}>›</span><Link href={sizesPath(lang)}><bdi>{t.sizes}</bdi></Link><span className={s.sep}>›</span>
          <Link href={stdHref}><bdi>{v.stdShort}</bdi></Link><span className={s.sep}>›</span><b><bdi>{v.name}</bdi></b>
        </div>

        <div className={s.hero}>
          <div>
            <div className={s.eyebrow}>{t.eyebrow(v.stdShort, rec.no)}</div>
            <h1 className={s.h1}>
              <bdi>{v.name}</bdi> {t.oring}
              <small dir="ltr">{v.id} × {v.cs} mm · {v.idIn}″ × {v.csIn}″</small>
            </h1>
            <p className={s.lead}>
              {t.lead(FACTS.materialCount, v.compounds.map(c => c.code).join(', '), FACTS.moq)} {v.sameAs}
            </p>
            {v.verifyNote && <p className={s.verify}>{glueTail(v.verifyNote)}</p>}
            <div className={s.dims}>
              <div><div className={s.k}>{t.dim.id}</div><div className={s.v} dir="ltr">{v.id} mm</div><div className={s.i} dir="ltr">{v.idIn} in</div></div>
              <div><div className={s.k}>{t.dim.cs}</div><div className={s.v} dir="ltr">{v.cs} mm</div><div className={s.i} dir="ltr">{v.csIn} in</div></div>
              <div><div className={s.k}>{t.dim.od}</div><div className={s.v} dir="ltr">{v.od} mm</div><div className={s.i} dir="ltr">{v.odIn} in</div></div>
            </div>
            {/* 견적은 바로 보내지 않고 문의서에 담는다 — 여러 규격을 모아 한 번에 (2026-11-28) */}
            <AddToInquiry lang={lang} homeHref={pathFor(lang)} line={{ key: rec.key, label: v.name, std: rec.std, idmm: rec.id_mm, wmm: rec.w_mm }} />
            <div className={s.cta}>
              <Link className={`${s.btn} ${s.secondary}`} href={homeAnchor(lang, '#ask')}>{t.ask}</Link>
            </div>
            <div className={s.note}>{glueTail(t.priceNote(FACTS.incoterm))}</div>
          </div>
          <div className={s.fig}>
            <svg viewBox="0 0 420 300" width="100%" role="img" aria-label={`${v.name}: ID ${v.id} mm, CS ${v.cs} mm`} direction="ltr">
              <circle cx="150" cy="150" r="112" fill="none" stroke="#1d1f20" strokeWidth="26" />
              <circle cx="150" cy="150" r="112" fill="none" stroke="#424244" strokeWidth="10" opacity=".5" />
              <line x1="51" y1="150" x2="249" y2="150" stroke="#ea5c2a" strokeWidth="2" />
              <polygon points="51,150 61,145 61,155" fill="#ea5c2a" />
              <polygon points="249,150 239,145 239,155" fill="#ea5c2a" />
              <rect x="100" y="128" width="100" height="20" rx="4" style={{ fill: "var(--panel)" }} />
              <text x="150" y="143" textAnchor="middle" fontFamily="Barlow" fontWeight="700" fontSize="14" fill="#ea5c2a">ID {v.id}</text>
              <g transform="translate(330,150)">
                <circle r="34" fill="#1d1f20" />
                <line x1="-34" y1="-52" x2="34" y2="-52" stroke="#ea5c2a" strokeWidth="2" />
                <line x1="-34" y1="-58" x2="-34" y2="-40" stroke="#ea5c2a" />
                <line x1="34" y1="-58" x2="34" y2="-40" stroke="#ea5c2a" />
                <text y="-62" textAnchor="middle" fontFamily="Barlow" fontWeight="700" fontSize="14" fill="#ea5c2a">CS {v.cs}</text>
              </g>
            </svg>
            <div className={s.cap}>{t.figCap}</div>
          </div>
        </div>

        <section className={s.block}>
          <h2 className={s.h2}>{t.xref.title}</h2>
          <p className={s.sub}>{glueTail(t.xref.sub)}</p>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead><tr><th>{t.xref.std}</th><th>{t.xref.size}</th><th>{t.xref.dims}</th><th>{t.xref.diff}</th><th><span className="sr-only">{t.xref.same} / {t.xref.close}</span></th></tr></thead>
              <tbody>
                <tr><td><bdi>{v.stdLabel}</bdi></td><td dir="ltr"><b>{rec.no}</b></td><td dir="ltr">{v.id} × {v.cs}</td><td>—</td><td><span className={`${s.tag} ${s.same}`}>{t.xref.this}</span></td></tr>
                {v.xref.map(x => (
                  <tr key={x.href}>
                    <td><bdi>{x.std}</bdi></td>
                    <td dir="ltr"><Link href={x.href}>{x.size}</Link></td>
                    <td dir="ltr">{x.dims}</td>
                    <td dir="ltr">{x.diff}</td>
                    <td><span className={`${s.tag} ${s[x.tag]}`}>{x.tag === 'same' ? t.xref.same : x.tag === 'close' ? t.xref.close : t.xref.other}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className={`${s.block} ${s.grid2}`}>
          <div>
            <h2 className={s.h2}>{t.comp.title}</h2>
            <p className={s.sub}>{glueTail(t.comp.sub(v.name))}</p>
            <div className={s.tableWrap}>
              <table className={s.table}>
                <thead><tr><th>{t.comp.compound}</th><th>{t.comp.temp}</th><th>{t.comp.weight}</th></tr></thead>
                <tbody>
                  {v.compounds.map(c => (
                    <tr key={c.code}><td><Link href={hubPath(lang, 'materials', c.code)}><b>{c.code}</b></Link></td><td dir="ltr">{glueTail(c.temp, 8)}</td><td dir="ltr">{c.weight}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* 재질 고르기 — 내화학성 표·재질 맞비교로 (2026-11-29 내부 링크: 규격 페이지 1만9천 쪽이 가리키게) */}
            <p className={s.sub} style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: '4px 12px' }}>
              <Link href={hubPath(lang, 'compat')}>{hubT(lang).compat.nav} →</Link>
              {VS_PAIRS.map(p => <Link key={vsSlug(p)} href={hubPath(lang, 'vs', vsSlug(p))} dir="ltr">{p[0]} vs {p[1]}</Link>)}
            </p>
          </div>
          <div>
            <h2 className={s.h2}>{t.groove.title}</h2>
            <p className={s.sub}>{glueTail(t.groove.sub(v.cs))}</p>
            <div className={s.tableWrap}>
              <table className={s.table}>
                <thead><tr><th>{t.groove.app}</th><th>{t.groove.squeeze}</th><th>{t.groove.depth}</th><th>{t.groove.width}</th></tr></thead>
                <tbody>
                  {v.grooves.map(g => (
                    <tr key={g.label}><td>{g.label}</td><td dir="ltr">{g.squeeze}</td><td dir="ltr">{g.depth}</td><td dir="ltr">{g.width}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className={s.sub} style={{ marginTop: 8 }}><Link href={hubPath(lang, 'gcalc')}>{hubT(lang).gcalc.nav} →</Link></p>
            <dl className={s.faq}>
              {t.faq(FACTS.moq, FACTS.materialCount, FACTS.incoterm).map(([q, a]) => (
                <div key={q}><dt>{q}</dt><dd>{glueTail(a)}</dd></div>
              ))}
            </dl>
          </div>
        </section>

        <section className={s.block}>
          <h2 className={s.h2}>{t.nearby(v.stdShort)}</h2>
          <div className={s.chips}>
            {v.nearby.map(n => <Link key={n.href} href={n.href}>{n.name}</Link>)}
            <Link href={stdHref}>{t.all(v.stdShort)}</Link>
          </div>
        </section>

        <a className={s.ask} href={homeAnchor(lang, '#ask')}>
          <div>
            <h3>{t.askBox.title}</h3>
            <p>{glueTail(t.askBox.text)}</p>
          </div>
          <div className={s.askIn}>{t.askBox.example}</div>
        </a>
      </main>
      <Foot lang={lang} altHref={l => specPath(rec, l)} />
    </div>
  );
}

export function SizesIndexView({ lang }: { lang: Lang }) {
  const t = SPEC_T[lang];
  const m = LANG_META[lang];
  const all = specPageRecords();
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: t.index.h1,
    url: abs(sizesPath(lang)),
    inLanguage: m.htmlLang,
    isPartOf: { '@id': `${SITE_URL}/#site` },
    breadcrumb: {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: t.home, item: abs(pathFor(lang)) },
        { '@type': 'ListItem', position: 2, name: t.sizes, item: abs(sizesPath(lang)) },
      ],
    },
  };
  return (
    <div className={s.page} lang={m.htmlLang} dir={m.dir}>
      {ldScript(ld)}
      <Top lang={lang} at="sizes" altHref={l => sizesPath(l)} />
      <main className={s.wrap}>
        <div className={s.crumb}><Link href={pathFor(lang)}><bdi>{t.home}</bdi></Link><span className={s.sep}>›</span><b><bdi>{t.sizes}</bdi></b></div>
        <h1 className={s.h1} style={{ marginTop: 16 }}>{t.index.h1}<small>{glueTail(t.index.h1sub)}</small></h1>
        <p className={s.printOnly} dir="ltr">{glueTail(abs(sizesPath(lang)).replace(/^https?:\/\//, ""))}</p>
        <p className={s.lead}>{glueTail(t.index.lead(FACTS.materialCount, FACTS.moq))}</p>
        <div className={s.chips} style={{ marginTop: 18 }}>
          {SPEC_PAGE_STDS.map(std => <a key={std} href={`#${stdAnchor(std)}`}>{stdShortOf(std, lang)}</a>)}
          <PrintButton label={t.index.printAll} />
        </div>
        {SPEC_PAGE_STDS.map(std => {
          const recs = all.filter(r => r.std === std);
          return (
            <section className={s.block} id={stdAnchor(std)} key={std}>
              <h2 className={s.h2}>{stdShortOf(std, lang)} <span style={{ fontWeight: 500, color: 'var(--color-neutral-700)' }}>· {t.index.count(recs.length)}</span><PrintButton label={t.index.print} one /></h2>
              {(CHART_STDS as readonly string[]).includes(std) && <p style={{ margin: '0 0 10px' }}><Link href={chartPath(std, lang)}><b>{fmt(CHART_T[lang].h1, { std: stdShortOf(std, lang) })} →</b></Link></p>}
              {std === 'AS568' && <DashSeries lang={lang} />}
              <ul className={s.list}>
                {recs.map(r => (
                  <li key={r.key}>
                    <Link href={specPath(r, lang)} dir="ltr">{displayName(r)}</Link>
                    <span dir="ltr">{r.id_mm.toFixed(2)} × {r.w_mm.toFixed(2)}</span>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </main>
      <Foot lang={lang} altHref={l => sizesPath(l)} />
    </div>
  );
}

// AS568 대시 번호 계열표 — 계열(첫 자리)별 대표 두께(가장 많은 값)·내경 범위·개수를 카탈로그에서 계산 (lib/dashI18n.ts 문장)
function DashSeries({ lang }: { lang: Lang }) {
  const D = DASH_T[lang];
  const rows = new Map<string, { w: Map<number, number>; min: number; max: number; n: number }>();
  for (const r of specPageRecords().filter(x => x.std === 'AS568')) {
    const k = r.key.match(/AS568-(\d)\d\d$/)?.[1];
    if (!k) continue;
    const g = rows.get(k) ?? { w: new Map(), min: Infinity, max: 0, n: 0 };
    g.w.set(r.w_mm, (g.w.get(r.w_mm) ?? 0) + 1); g.min = Math.min(g.min, r.id_mm); g.max = Math.max(g.max, r.id_mm); g.n++;
    rows.set(k, g);
  }
  const nf = (n: number, d = 2) => n.toFixed(d);
  return (
    <div style={{ margin: '4px 0 18px' }}>
      <h3 style={{ fontSize: 17, margin: '0 0 4px' }}>{D.h}</h3>
      <p className={s.sub} style={{ margin: '0 0 8px' }}>{glueTail(D.intro)}</p>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead><tr><th>{D.colSeries}</th><th>{D.colCs}</th><th>{D.colId}</th><th>{D.colCount}</th></tr></thead>
          <tbody>
            {[...rows].sort(([a], [b]) => a.localeCompare(b)).map(([k, g]) => {
              const [top, cnt] = [...g.w].sort((a, b) => b[1] - a[1])[0];
              const main = cnt / g.n >= 0.9;
              return (
                <tr key={k}>
                  <td dir="ltr"><b>-{k}xx</b></td>
                  <td dir="ltr">{main ? `${nf(top)} mm · ${(top / 25.4).toFixed(3)} in` : D.varies}</td>
                  <td dir="ltr">{nf(g.min)} – {nf(g.max)} mm</td>
                  <td>{g.n}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className={s.sub} style={{ margin: '6px 0 0', fontSize: 13 }}>{glueTail(D.note)}</p>
    </div>
  );
}

// ── 규격별 치수표 (/o-ring/chart/<as568|iso3601|jis>) — 카탈로그 전 규격을 한 표로: 크기·내경·두께·외경(AS568은 인치 함께) (2026-12-02) ──
const chartVars = (std: string, lang: Lang) => ({
  std: stdShortOf(std, lang), n: specPageRecords().filter(r => r.std === std).length.toLocaleString('en-US'), m: FACTS.materialCount, moq: FACTS.moq,
});

export function chartMetadata(std: string, lang: Lang): Metadata {
  const t = CHART_T[lang];
  const v = chartVars(std, lang);
  const title = fmt(t.title, v);
  const description = fmt(t.desc, v);
  return {
    title,
    description,
    alternates: alternates(l => chartPath(std, l), lang),
    openGraph: { type: 'website', siteName: FACTS.brand, title, description, url: abs(chartPath(std, lang)), locale: LANG_META[lang].ogLocale, images: OG_IMAGES },
  };
}

export function ChartView({ std, lang }: { std: string; lang: Lang }) {
  const t = CHART_T[lang];
  const st = SPEC_T[lang];
  const m = LANG_META[lang];
  const v = chartVars(std, lang);
  const recs = specPageRecords().filter(r => r.std === std);
  const inch = std === 'AS568';
  const h1 = fmt(t.h1, v);
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'CollectionPage', name: h1, url: abs(chartPath(std, lang)), inLanguage: m.htmlLang, isPartOf: { '@id': `${SITE_URL}/#site` }, publisher: { '@id': `${SITE_URL}/#org` } },
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: st.home, item: abs(pathFor(lang)) },
        { '@type': 'ListItem', position: 2, name: st.sizes, item: abs(sizesPath(lang)) },
        { '@type': 'ListItem', position: 3, name: h1, item: abs(chartPath(std, lang)) },
      ] },
    ],
  };
  const f = (n: number, d = 2) => n.toFixed(d);
  return (
    <div className={s.page} lang={m.htmlLang} dir={m.dir}>
      {ldScript(ld)}
      <Top lang={lang} at="sizes" altHref={l => chartPath(std, l)} />
      <main className={s.wrap}>
        <div className={s.crumb}><Link href={pathFor(lang)}><bdi>{st.home}</bdi></Link><span className={s.sep}>›</span><Link href={sizesPath(lang)}><bdi>{st.sizes}</bdi></Link><span className={s.sep}>›</span><b><bdi>{v.std}</bdi></b></div>
        <h1 className={s.h1} style={{ marginTop: 16 }}>{h1}</h1>
        <p className={s.lead}>{glueTail(fmt(t.lead, v))}</p>
        <div className={s.chips} style={{ marginTop: 14 }}>
          {CHART_STDS.filter(x => x !== std).map(x => <Link key={x} href={chartPath(x, lang)}>{stdShortOf(x, lang)}</Link>)}
          <Link href={sizesPath(lang)}>{t.full}</Link>
          <PrintButton label={st.index.print} />
        </div>
        {inch && <section className={s.block}><DashSeries lang={lang} /></section>}
        <section className={s.block}>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead><tr>
                <th>{t.colSize}</th><th>{t.colId}</th><th>{t.colCs}</th>
                {inch && <><th>ID ({t.inch})</th><th>CS ({t.inch})</th></>}
                <th>{t.colOd}</th>
              </tr></thead>
              <tbody>
                {recs.map(r => (
                  <tr key={r.key}>
                    <td dir="ltr"><Link href={specPath(r, lang)}>{displayName(r)}</Link></td>
                    <td dir="ltr">{f(r.id_mm)}</td>
                    <td dir="ltr">{f(r.w_mm)}</td>
                    {inch && <><td dir="ltr">{f(r.id_mm / 25.4, 3)}</td><td dir="ltr">{f(r.w_mm / 25.4, 3)}</td></>}
                    <td dir="ltr">{f(r.id_mm + 2 * r.w_mm)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <a className={s.ask} href={homeAnchor(lang, '#ask')}>
          <div><h3>{st.askBox.title}</h3><p>{glueTail(st.askBox.text)}</p></div>
          <div className={s.askIn}>{st.askBox.example}</div>
        </a>
      </main>
      <Foot lang={lang} altHref={l => chartPath(std, l)} />
    </div>
  );
}
