import Link from 'next/link';
import { LANG_META, pathFor } from '@/app/site';
import { FACTS, hasContact } from '@/lib/facts';
import { LANGS, T, type Lang } from '@/lib/i18n';
import { SIZES_LABEL, sizesHref } from '@/lib/specLabels';
import { hubT } from '@/lib/hub';
import { ORDER_T } from '@/lib/orderI18n';
import { hubPath } from '@/lib/hubPaths';
import { CHART_STDS, chartPath, stdShortOf } from '@/lib/specPage';
import InquiryBar from './InquiryBar';

/** 사이트 지도 링크 이름 (각 언어) */
const SITE_MAP: Record<Lang, string> = {
  en: 'Site map', zh: '网站地图', 'zh-tw': '網站地圖', ja: 'サイトマップ', de: 'Sitemap', es: 'Mapa del sitio', fr: 'Plan du site', pt: 'Mapa do site', ru: 'Карта сайта',
  ar: 'خريطة الموقع', hi: 'साइट मैप', id: 'Peta situs', vi: 'Sơ đồ trang', th: 'แผนผังเว็บไซต์', tr: 'Site haritası', it: 'Mappa del sito', pl: 'Mapa strony', ko: '사이트맵',
};

/** 푸터 — 회사 사실은 lib/facts.ts에서만 읽는다. 연락처 미확정이면 자리만 표시한다 (데모 번호 금지). */
/** altHref: 언어 링크가 가리킬 «같은 페이지»의 언어판 주소 (없으면 각 언어 홈). 영어 전용 페이지는 showLangs=false */
const BIZ_KO = ['(주)그릿코퍼레이션', '대표 송시형', '사업자등록번호 130-88-01458', '통신판매업 신고 제2025-부산금정-0007호', '부산광역시 금정구 조리2길 28, B동'];
const BIZ_EN = ['Grit Corporation Co., Ltd.', 'CEO Sihyung Song', 'Business reg. no. 130-88-01458', 'Mail-order reg. no. 2025-Busan Geumjeong-0007', 'Building B, 28, Jori 2-gil, Geumjeong-gu, Busan, Korea'];

export default function Footer({ lang, altHref, showLangs = true }: { lang: Lang; altHref?: (l: Lang) => string; showLangs?: boolean }) {
  const t = T[lang];
  const h = hubT(lang);

  return (
    <section id="contact" style={{ padding: '0 0 40px' }}>
      <InquiryBar lang={lang} homeHref={pathFor(lang)} />
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 clamp(20px,5vw,64px)' }}>
        <footer
          style={{
            marginTop: 0,
            borderTop: '1px solid var(--color-divider)',
            paddingTop: 22,
            display: 'flex',
            flexWrap: 'wrap',
            gap: '14px 40px',
            justifyContent: 'space-between',
            fontSize: 13.5,
            color: 'color-mix(in srgb, var(--color-text) 65%, transparent)',
          }}
        >
          <div style={{ minWidth: 240, maxWidth: 460 }}>
            <p style={{ margin: 0, fontWeight: 700, color: 'var(--color-text)', fontSize: 15 }}>{t.footCo}</p>
            <p style={{ margin: '4px 0 0' }}>{t.footParent}</p>
            {hasContact() ? (
              <p style={{ margin: '8px 0 0', fontSize: 16 }}>
                {FACTS.phone && (
                  <a href={`tel:${FACTS.phone.replace(/[^\d+]/g, '')}`} style={{ fontWeight: 700, textDecoration: 'none', color: 'var(--color-text)', direction: 'ltr', unicodeBidi: 'isolate' }}>
                    TEL {FACTS.phone}
                  </a>
                )}
                {FACTS.phone && ' · '}
                {t.footHours}
                {FACTS.email && (
                  <>
                    <br />
                    <a href={`mailto:${FACTS.email}`} style={{ fontSize: 13.5 }}>{FACTS.email}</a>
                  </>
                )}
              </p>
            ) : (
              <p style={{ margin: '8px 0 0' }}>
                {t.footContactTbd} · {t.footHours}
              </p>
            )}
          </div>
          <div style={{ maxWidth: 420 }}>
            <p style={{ margin: 0, fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: '.05em', direction: 'ltr', unicodeBidi: 'isolate' }}>
              AS568 · ISO 3601 · JIS B 2401 · KS B 2805 · DIN 3771 · BS 1806 · SMS 1586 · NF T 47-501
            </p>
            <p style={{ margin: '8px 0 0', fontSize: 12.5 }}>{t.secure}</p>
            <p style={{ margin: '8px 0 0', fontSize: 12.5, display: 'flex', gap: 14, flexWrap: 'wrap' }}>
              <a href={sizesHref(lang)} style={{ color: 'var(--color-accent-700)', textDecoration: 'none' }}>{SIZES_LABEL[lang]}</a>
              {/* 규격별 치수표 — 모든 페이지에서 링크 (2026-12-02) */}
              {CHART_STDS.map(std => <a key={std} href={chartPath(std, lang)} style={{ color: 'var(--color-accent-700)', textDecoration: 'none' }}>{stdShortOf(std, lang)}</a>)}
              {/* 핵심 가이드·도구 — 모든 페이지(규격 페이지 1만9천 쪽 포함)에서 링크해 검색엔진이 먼저 찾게 한다 (2026-11-29 색인 개선) */}
              <a href={hubPath(lang, 'guides')} style={{ color: 'var(--color-accent-700)', textDecoration: 'none' }}>{h.guides}</a>
              <a href={hubPath(lang, 'compat')} style={{ color: 'var(--color-accent-700)', textDecoration: 'none' }}>{h.compat.nav}</a>
              <a href={hubPath(lang, 'gcalc')} style={{ color: 'var(--color-accent-700)', textDecoration: 'none' }}>{h.gcalc.nav}</a>
              <a href={hubPath(lang, 'finder')} style={{ color: 'var(--color-accent-700)', textDecoration: 'none' }}>{h.nav.finder}</a>
              <a href={hubPath(lang, 'order')} style={{ color: 'var(--color-accent-700)', textDecoration: 'none' }}>{ORDER_T[lang].nav}</a>
              <a href="/site-map" style={{ color: 'var(--color-accent-700)', textDecoration: 'none' }}>{SITE_MAP[lang]}</a>
              <a href="/privacy" style={{ color: 'var(--color-accent-700)', textDecoration: 'none' }}>{t.footPrivacy}</a>
              <a href="/terms" style={{ color: 'var(--color-accent-700)', textDecoration: 'none' }}>{t.footTerms}</a>
            </p>
            <p style={{ margin: '8px 0 0', fontSize: 12 }}>{t.footLegal}</p>
            {/* 사업자 정보 — 전자상거래법 표시 의무 (통신판매업 신고증 2026-12-01) */}
            <p className="wrap-balance" style={{ margin: '8px 0 0', fontSize: 11.5, lineHeight: 1.6 }}>
              {(lang === 'ko' ? BIZ_KO : BIZ_EN).map((x, i, all) => (
                // 마지막 주소는 길어서 줄바꿈을 허용하되, 끝 낱말과 «확인» 링크는 붙인다
                i < all.length - 1
                  ? <span key={i}><span style={{ whiteSpace: 'nowrap' }}>{x}</span>{' · '}</span>
                  : <span key={i}>{x.replace(/ (\S+)$/, '\u00a0$1')}{'\u00a0·\u00a0'}</span>
              ))}
              <a href="https://www.ftc.go.kr/bizCommPop.do?wrkr_no=1308801458" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', whiteSpace: 'nowrap' }}>{lang === 'ko' ? '사업자정보 확인' : 'Verify'}</a>
            </p>
          </div>

          {/* 언어 링크 목록 — 검색엔진이 18개 언어판을 전부 발견하도록 실제 링크로 둔다 (헤더의 select는 크롤되지 않는다) */}
          {showLangs && <nav aria-label={t.langsLabel} style={{ flexBasis: '100%', borderTop: '1px dashed var(--color-divider)', paddingTop: 12 }}>
            <p style={{ margin: 0, display: 'flex', flexWrap: 'wrap', gap: '4px 14px', fontSize: 12.5 }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, letterSpacing: '.08em', color: 'var(--color-accent-700)', alignSelf: 'center' }}>
                {t.langsLabel}
              </span>
              {LANGS.map(l => (
                <Link
                  key={l}
                  href={altHref ? altHref(l) : pathFor(l)}
                  hrefLang={LANG_META[l].hreflang}
                  lang={LANG_META[l].htmlLang}
                  aria-current={l === lang ? 'page' : undefined}
                  style={{
                    color: l === lang ? 'var(--color-text)' : 'inherit',
                    fontWeight: l === lang ? 700 : 400,
                    textDecoration: 'none',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {LANG_META[l].name}
                </Link>
              ))}
            </p>
          </nav>}
        </footer>
      </div>
    </section>
  );
}
