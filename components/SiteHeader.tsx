'use client';

// 사이트 공통 머리 — 홈·규격·가이드·법적 고지 모든 페이지가 같은 로고·메뉴·언어 선택을 쓴다.
// 항목 이름과 주소는 서버에서 받아 온다(언어별). 언어를 바꾸면 «같은 페이지»의 그 언어판으로 이동한다.
import { useRouter } from 'next/navigation';
import { LANG_META } from '@/app/site';
import { FACTS } from '@/lib/facts';
import { LANGS, type Lang } from '@/lib/i18n';

export interface NavItem { href: string; label: string; current?: boolean }

const MENU: Record<Lang, string> = {
  en: 'Menu', ko: '메뉴', ja: 'メニュー', zh: '菜单', 'zh-tw': '選單', de: 'Menü', es: 'Menú', fr: 'Menu', pt: 'Menu', ru: 'Меню',
  ar: 'القائمة', hi: 'मेनू', id: 'Menu', vi: 'Menu', th: 'เมนู', tr: 'Menü', it: 'Menu', pl: 'Menu',
};

export default function SiteHeader({ lang, brandHref, items, langHrefs, ariaLang, minimal }: {
  lang: Lang;
  /** 홈 첫 화면 — 로고는 제목 문장 안에 있으므로 머리에는 언어 선택과 ≡ 메뉴만 (2026-11-29 B안) */
  minimal?: boolean;
  brandHref: string;
  items: NavItem[];
  /** 언어별 이동 주소 (없으면 언어 선택을 숨긴다 — 영어 전용 페이지) */
  langHrefs?: Partial<Record<Lang, string>>;
  ariaLang: string;
}) {
  const router = useRouter();
  return (
    <header
      className="nav"
      style={{
        position: 'sticky', top: 0, zIndex: 120,
        background: 'color-mix(in srgb, var(--color-bg) 94%, transparent)',
        backdropFilter: 'blur(8px)',
        borderBottom: minimal ? '1px solid transparent' : '1px solid var(--color-divider)',
        flexWrap: 'wrap', rowGap: 6,
      }}
    >
      {minimal && (
        <a href={brandHref} className="nav-brand nav-brand-mini" aria-label={FACTS.brand} style={{ color: 'inherit', textDecoration: 'none' }}>
          <span style={{ fontFamily: 'var(--font-logo), cursive', fontWeight: 400, fontSize: 26, lineHeight: 1, letterSpacing: '.01em', whiteSpace: 'nowrap', direction: 'ltr' }}>
            <span style={{ color: 'var(--color-accent)' }}>O</span>-Ring Solution
          </span>
        </a>
      )}
      {!minimal && (
        <>
      <a href={brandHref} className="nav-brand" aria-label={FACTS.brand} style={{ display: 'inline-flex', alignItems: 'baseline', color: 'inherit', textDecoration: 'none' }}>
        <span style={{ fontFamily: 'var(--font-logo), cursive', fontWeight: 400, fontSize: 29, lineHeight: 1, letterSpacing: '.01em', whiteSpace: 'nowrap', direction: 'ltr' }}>
          <span style={{ color: 'var(--color-accent)' }}>O</span>-Ring Solution
        </span>
      </a>
      {items.map(it => (
        <a key={it.href} href={it.href} aria-current={it.current ? 'page' : undefined} style={it.current ? { fontWeight: 600 } : undefined}>
          {it.label}
        </a>
      ))}
      {FACTS.phone && (
        <a href={`tel:${FACTS.phone.replace(/[^\d+]/g, '')}`} style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, letterSpacing: '.02em', whiteSpace: 'nowrap', direction: 'ltr' }}>
          {FACTS.phone}
        </a>
      )}
        </>
      )}
      {/* 언어 선택이 없는 페이지(영어 전용)도 메뉴가 홈처럼 가운데 오도록 오른쪽 자리를 비워 둔다 */}
      {!langHrefs && <span aria-hidden style={{ marginInlineStart: 'auto' }} />}
      {langHrefs && (
        <label className="lang-pick" style={{ marginInlineStart: 'auto' }}>
          <span className="sr-only">{ariaLang}</span>
          <select id="lang-select" className="lang-select" value={lang} aria-label={ariaLang} onChange={e => { const h = langHrefs[e.target.value as Lang]; try { sessionStorage.setItem('ors-lang-manual', '1'); } catch { /* 무시 */ } if (h) router.push(h); }}>
            {LANGS.filter(l => langHrefs[l]).map(l => (
              <option key={l} value={l} lang={LANG_META[l].htmlLang}>{LANG_META[l].name}</option>
            ))}
          </select>
        </label>
      )}
      {minimal && (
        <details className="nav-menu">
          <summary aria-label={MENU[lang]} title={MENU[lang]}>
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5.5h14M3 10h14M3 14.5h14" stroke="currentColor" strokeWidth="1.6" fill="none" /></svg>
          </summary>
          <nav aria-label={MENU[lang]}>
            {items.map(it => (
              <a key={it.href} href={it.href} aria-current={it.current ? 'page' : undefined}>{it.label}</a>
            ))}
          </nav>
        </details>
      )}
    </header>
  );
}
