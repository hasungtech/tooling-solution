import Link from 'next/link';
import { FACTS } from '@/lib/facts';
import { MEDIA_GUIDE } from '@/lib/catalog/materials';
import { fmt, hubT } from '@/lib/hub';
import { hubPath } from '@/lib/hubPaths';
import type { Lang } from '@/lib/i18n';
import { SIZES_LABEL, sizesHref } from '@/lib/specLabels';
import { CHART_T } from '@/lib/chartI18n';
import { CHART_STDS, S_SERIES, chartPath, displayName, specPageRecords, specPath, stdShortOf } from '@/lib/specPage';
import { byKey } from '@/lib/catalog/search';
import { POPULAR, POPULAR_H } from '@/lib/popular';
import { MATERIALS } from '@/lib/catalog/materials';
import { VS_PAIRS, mediaPath, vsSlug, type MediaKey } from '@/lib/hubPaths';

const cap = (x: string) => x.charAt(0).toLocaleUpperCase() + x.slice(1);


/** 홈 «자료» 묶음 — 규격 찾기·규격 목록·재질·고장 진단·홈 설계로 가는 카드 (서버에서 그려 검색엔진도 링크를 따라간다) */
export default function HomeResources({ lang }: { lang: Lang }) {
  const t = hubT(lang);
  const n = specPageRecords().length.toLocaleString('en-US');
  const cards = [
    { href: hubPath(lang, 'finder'), title: t.finder.h1, sub: t.finder.h1sub },
    { href: sizesHref(lang), title: SIZES_LABEL[lang], sub: `${n} · AS568 · ISO 3601 · JIS B 2401 · ${S_SERIES[lang]} · Metric` },
    { href: hubPath(lang, 'materials'), title: t.materials.h1, sub: fmt(t.materials.h1sub, { n: FACTS.materialCount }) },
    { href: hubPath(lang, 'failure'), title: t.failure.h1, sub: t.failure.h1sub },
    { href: hubPath(lang, 'groove'), title: t.groove.h1, sub: t.groove.h1sub },
    { href: hubPath(lang, 'gcalc'), title: t.gcalc.h1, sub: t.gcalc.h1sub },
    { href: hubPath(lang, 'compat'), title: t.compat.h1, sub: 'NBR · FKM · EPDM · VMQ · FFKM …' },
  ];
  return (
    <section id="guides" style={{ padding: '56px 0 24px' }}>
      <div style={{ maxWidth: 1080, margin: '0 auto', padding: '0 clamp(20px,5vw,64px)' }}>
        <h2 style={{ fontSize: 'clamp(26px,3vw,36px)', textAlign: 'center', margin: '0 0 22px', wordBreak: 'keep-all' }}>
          <Link href={hubPath(lang, 'guides')} style={{ color: 'inherit', textDecoration: 'none' }}>{t.guides}</Link>
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
          {cards.map(c => (
            <Link key={c.href} href={c.href} style={{ display: 'block', padding: '18px 18px 16px', border: '1px solid var(--color-divider)', borderTop: '2px solid var(--color-text)', borderRadius: 0, background: 'color-mix(in srgb, var(--color-bg) 45%, #fff)', color: 'inherit', textDecoration: 'none' }}>
              <div className="wrap-balance" style={{ fontFamily: 'var(--font-heading)', fontWeight: 600, fontSize: 20, lineHeight: 1.3, wordBreak: 'keep-all' }}>{c.title}{'\u00a0'}<span aria-hidden style={{ color: 'var(--color-accent)' }}>→</span></div>
              <div className="wrap-balance" style={{ marginTop: 6, fontSize: 14, lineHeight: 1.45, color: 'color-mix(in srgb, var(--color-text) 68%, transparent)', wordBreak: 'keep-all' }}>{c.sub}</div>
            </Link>
          ))}
        </div>
        {/* 2026-11-30 색인 개선: 홈 18개 중 14개가 «크롤링됨 - 색인 안 됨»(내용이 얇음), 재질별 페이지 138/144쪽이 «구글이 모름»
            → 홈에서 자주 찾는 규격·재질 8종·매체별 가이드·재질 비교로 바로 가는 링크 (서버에서 그려 검색엔진도 따라간다) */}
        <div style={{ marginTop: 26, display: 'grid', gap: 18 }}>
          <div>
            <h3 style={{ fontSize: 18, margin: '0 0 8px' }}>{POPULAR_H[lang]}</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 16px', fontSize: 14.5 }}>
              {POPULAR.map(k => byKey(k)).filter(Boolean).map(r => (
                <Link key={r!.key} href={specPath(r!, lang)} dir="ltr" style={{ color: 'var(--color-accent-700)' }}>{displayName(r!)}{/×/.test(displayName(r!)) ? null : <span style={{ color: 'color-mix(in srgb, var(--color-text) 60%, transparent)' }}> {r!.id_mm} × {r!.w_mm}</span>}</Link>
              ))}
            </div>
            {/* 규격별 치수표 (2026-12-02) */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 16px', fontSize: 14.5, marginTop: 8 }}>
              {CHART_STDS.map(std => <Link key={std} href={chartPath(std, lang)} style={{ color: 'var(--color-accent-700)', fontWeight: 600 }}>{fmt(CHART_T[lang].h1, { std: stdShortOf(std, lang) })} →</Link>)}
            </div>
          </div>
          <div>
            <h3 style={{ fontSize: 18, margin: '0 0 8px' }}><Link href={hubPath(lang, 'materials')} style={{ color: 'inherit' }}>{t.nav.materials}</Link></h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 16px', fontSize: 14.5 }}>
              {MATERIALS.map(m => {
                const it = t.materials.items[m.code as keyof typeof t.materials.items];
                return <Link key={m.code} href={hubPath(lang, 'materials', m.code)} style={{ color: 'var(--color-accent-700)' }}><b dir="ltr">{m.code}</b> <span style={{ color: 'color-mix(in srgb, var(--color-text) 60%, transparent)' }}>{it.temp.split(/\s*[(（]/)[0]}</span></Link>;
              })}
              {VS_PAIRS.map(p => <Link key={vsSlug(p)} href={hubPath(lang, 'vs', vsSlug(p))} dir="ltr" style={{ color: 'var(--color-accent-700)' }}>{p[0]} vs {p[1]}</Link>)}
            </div>
          </div>
          <div>
            <h3 style={{ fontSize: 18, margin: '0 0 8px' }}>{t.mediaPage.indexH}</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 16px', fontSize: 14.5 }}>
              {MEDIA_GUIDE.map(g => <Link key={g.media} href={mediaPath(lang, g.media as MediaKey)} style={{ color: 'var(--color-accent-700)' }}>{cap(t.mediaPage.names[g.media as MediaKey])}</Link>)}
              <Link href={hubPath(lang, 'measure')} style={{ color: 'var(--color-accent-700)' }}>{t.measure.nav}</Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
