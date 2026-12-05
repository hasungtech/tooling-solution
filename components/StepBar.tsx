'use client';

import { useLang } from './LangContext';

/** 진행 스텝 — 수신 → 분석 → 답변 (완료 시 오렌지 채움 ✓) */
export default function StepBar({ phase }: { phase: number }) {
  const { t } = useLang();

  return (
    <div aria-hidden="true" style={{ display: 'flex', alignItems: 'center', gap: 0, padding: '18px 4px 0' }}>
      {t.steps.map((label, i) => {
        const run = phase === i + 1;
        const done = phase > i + 1;
        return (
          <div key={label} style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 9 }}>
            <span
              style={{
                width: 26,
                height: 26,
                display: 'grid',
                placeItems: 'center',
                fontFamily: 'var(--font-mono)',
                fontSize: 12,
                flexShrink: 0,
                border: '1px solid',
                ...(done
                  ? { borderColor: 'var(--color-accent)', background: 'var(--color-accent)', color: 'var(--color-bg)' }
                  : run
                    ? { borderColor: 'var(--color-accent)', color: 'var(--color-accent-700)', background: 'var(--color-bg)' }
                    : {
                        borderColor: 'var(--color-divider)',
                        color: 'color-mix(in srgb, var(--color-text) 45%, transparent)',
                        background: 'var(--color-bg)',
                      }),
              }}
            >
              {done ? '✓' : String(i + 1)}
            </span>
            <span
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: run || done ? 'var(--color-text)' : 'color-mix(in srgb, var(--color-text) 45%, transparent)',
              }}
            >
              {label}
            </span>
            {i < t.steps.length - 1 && (
              <span style={{ flex: 1, height: 1, background: 'var(--color-divider)', margin: '0 12px' }} />
            )}
          </div>
        );
      })}
    </div>
  );
}
