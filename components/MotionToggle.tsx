'use client';

import { useLang } from './LangContext';
import { useMotion } from './MotionContext';

/** 화면 내 모션 일시정지/재생 토글 (모션 접근성) */
export default function MotionToggle({ style }: { style?: React.CSSProperties }) {
  const { t } = useLang();
  const { paused, showToggle, toggle } = useMotion();
  if (!showToggle) return null;

  return (
    <button
      type="button"
      className="btn btn-icon btn-secondary"
      onClick={toggle}
      aria-label={paused ? t.play : t.pause}
      style={{ position: 'absolute', zIndex: 6, background: 'var(--color-bg)', ...style }}
    >
      {paused ? (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true">
          <polygon points="6 3 20 12 6 21 6 3" />
        </svg>
      ) : (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true">
          <rect x="14" y="4" width="4" height="16" />
          <rect x="6" y="4" width="4" height="16" />
        </svg>
      )}
    </button>
  );
}
