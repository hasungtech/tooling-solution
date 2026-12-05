'use client';

// 모든 페이지 오른쪽 아래 «문의서 · n» — 문의서에 줄이 있을 때만. 누르면 홈 대화창(문의서 패널)으로.
// 홈에서는 대화창 옆에 문의서가 이미 보이므로 숨긴다.

import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { useSheet } from '@/lib/inquiryStore';
import { INQ_T } from '@/lib/inquiryI18n';
import type { Lang } from '@/lib/i18n';

export default function InquiryBar({ lang, homeHref }: { lang: Lang; homeHref: string }) {
  const sheet = useSheet();
  const path = usePathname();
  const [small, setSmall] = useState(false);
  if (!sheet.length || path === homeHref) return null;
  const t = INQ_T[lang];
  const labels = sheet.slice(0, 3).map(l => l.label).join(' · ') + (sheet.length > 3 ? ' …' : '');
  return (
    <div
      role="region"
      aria-label={t.title}
      style={{
        position: 'fixed',
        insetInlineEnd: 14,
        bottom: 'calc(14px + env(safe-area-inset-bottom))',
        zIndex: 60,
        display: 'flex',
        alignItems: 'stretch',
        maxWidth: 'calc(100vw - 28px)',
        background: 'var(--color-text)',
        color: 'var(--color-bg)',
        boxShadow: '0 6px 20px rgba(0,0,0,.28)',
      }}
    >
      <a href={`${homeHref}#ask`} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: small ? '10px 14px' : '10px 12px 10px 16px', color: 'inherit', textDecoration: 'none', minWidth: 0 }}>
        <span style={{ minWidth: 0 }}>
          <b style={{ display: 'block', fontSize: 15 }}>{t.bar(sheet.length)}</b>
          {!small && <span style={{ display: 'block', fontSize: 12.5, opacity: 0.75, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 260 }} dir="ltr">{labels}</span>}
        </span>
        {!small && <span style={{ background: 'var(--color-accent-600)', color: '#fff', fontWeight: 700, padding: '8px 12px', whiteSpace: 'nowrap' }}>{t.open}</span>}
      </a>
      <button
        type="button"
        onClick={() => setSmall(v => !v)}
        aria-label={small ? t.open : t.hide}
        title={small ? t.open : t.hide}
        style={{ border: 'none', borderInlineStart: '1px solid rgba(255,255,255,.2)', background: 'transparent', color: 'inherit', cursor: 'pointer', padding: '0 10px', fontSize: 14 }}
      >
        {small ? '▴' : '▾'}
      </button>
    </div>
  );
}
