'use client';
// 서버 액션 버튼 — 누르면 바로 «처리 중…»으로 바뀌어 눌린 걸 알 수 있게 (AI 작성은 30초~1분 걸린다)
import { useFormStatus } from 'react-dom';
import type { CSSProperties, ReactNode } from 'react';

export function PendingButton({ name, value, style, children, busy }: { name?: string; value?: string; style: CSSProperties; children: ReactNode; busy: string }) {
  const { pending, data } = useFormStatus();
  const mine = pending && (!name || data?.get(name) === value);
  return (
    <button type="submit" name={name} value={value} disabled={pending} aria-busy={mine} style={{ ...style, opacity: pending && !mine ? 0.5 : 1, cursor: pending ? 'wait' : 'pointer' }}>
      {mine ? busy : children}
    </button>
  );
}
