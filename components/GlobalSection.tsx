'use client';

import Globe from './Globe';
import MotionToggle from './MotionToggle';
import { useLang } from './LangContext';

/** 글로벌 섹션 — 중앙 정렬 타이틀 + 인터랙티브 3D 지구본 + 오버레이 문구 */
export default function GlobalSection() {
  const { t } = useLang();

  return (
    <section id="strength" style={{ padding: '72px 0 84px' }}>
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 clamp(20px,5vw,64px)' }}>
        <h2 style={{ fontSize: 'clamp(28px,3.4vw,40px)', textAlign: 'center', margin: '0 0 10px', wordBreak: 'keep-all' }}>
          {t.gloTitle}
        </h2>
        <p
          style={{
            fontSize: 17.5,
            textAlign: 'center',
            maxWidth: '62ch',
            margin: '0 auto',
            color: 'color-mix(in srgb, var(--color-text) 72%, transparent)',
            wordBreak: 'keep-all',
          }}
        >
          {t.gloLead}
        </p>

        <figure style={{ position: 'relative', margin: 0, background: 'var(--color-bg)' }}>
          <div style={{ padding: '18px 0 6px' }}>
            <div
              id="global"
              style={{ position: 'relative', height: 'clamp(380px,46vw,560px)', maxWidth: 800, margin: '0 auto' }}
            >
              <Globe />

              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: 'clamp(4px,2vw,22px)',
                  zIndex: 5,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                  pointerEvents: 'none',
                  padding: '0 12px',
                }}
              >
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 10.5,
                    letterSpacing: '.28em',
                    fontWeight: 700,
                    color: 'var(--color-accent-700)',
                    background: 'color-mix(in srgb, var(--color-bg) 80%, transparent)',
                    padding: '4px 12px',
                  }}
                >
                  GLOBAL DELIVERY
                </span>
                <span
                  style={{
                    marginTop: 8,
                    fontFamily: 'var(--font-heading)',
                    fontWeight: 600,
                    fontSize: 'clamp(24px,3.4vw,42px)',
                    lineHeight: 1.22,
                    wordBreak: 'keep-all',
                    background: 'color-mix(in srgb, var(--color-bg) 72%, transparent)',
                    backdropFilter: 'blur(2px)',
                    padding: '2px 16px 5px',
                  }}
                >
                  {t.gloOver1}
                  <em style={{ display: 'block', fontStyle: 'normal', color: 'var(--color-accent-600)' }}>
                    {t.gloOver2}
                  </em>
                </span>
              </div>

              <MotionToggle style={{ right: 12, bottom: 10 }} />
            </div>
          </div>
        </figure>
      </div>
    </section>
  );
}
