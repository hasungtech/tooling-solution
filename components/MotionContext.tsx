'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

interface MotionValue {
  /** 사용자가 접근성 설정으로 모션을 줄인 상태 */
  reduced: boolean;
  /** 실제 정지 여부 (일시정지 버튼 또는 reduced) */
  paused: boolean;
  /** 일시정지 버튼 노출 여부 — reduced 환경에서는 정지 프레임이므로 숨긴다 */
  showToggle: boolean;
  toggle: () => void;
}

const Ctx = createContext<MotionValue | null>(null);

export function MotionProvider({
  autoMotion = true,
  children,
}: {
  autoMotion?: boolean;
  children: React.ReactNode;
}) {
  const [reduced, setReduced] = useState(false);
  const [paused, setPaused] = useState(!autoMotion);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const toggle = useCallback(() => setPaused(p => !p), []);

  const value = useMemo<MotionValue>(
    () => ({ reduced, paused: paused || reduced, showToggle: !reduced, toggle }),
    [reduced, paused, toggle]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useMotion(): MotionValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useMotion must be used inside <MotionProvider>');
  return v;
}
