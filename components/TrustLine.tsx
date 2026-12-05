'use client';

import { useLang } from './LangContext';

/**
 * 첫 화면 약속 1줄 — 숫자는 lib/facts.ts에서만 온다.
 * 정적 텍스트(카운터 애니메이션 없음)여야 검색엔진·AI가 그대로 읽는다.
 */
export default function TrustLine() {
  const { t } = useLang();
  const items = [t.trust1, t.trust2];
  return (
    <p
      style={{
        margin: '14px auto 0',
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'center',
        gap: '6px 0',
        width: 'fit-content',
        maxWidth: '100%',
        fontFamily: 'var(--font-body)',
        fontWeight: 500,
        fontSize: 13.5,
        letterSpacing: '.01em',
        color: 'color-mix(in srgb, var(--color-text) 78%, transparent)',
        background: 'color-mix(in srgb, var(--color-bg) 82%, transparent)',
        backdropFilter: 'blur(3px)',
        padding: '6px 14px',
        wordBreak: 'keep-all',
      }}
    >
      {items.map((s, i) => (
        <span key={s} style={{ display: 'inline-flex', alignItems: 'center' }}>
          {i > 0 && (
            <span aria-hidden="true" style={{ width: 5, height: 5, background: 'var(--color-accent)', margin: '0 12px', flex: 'none' }} />
          )}
          {s}
        </span>
      ))}
    </p>
  );
}
