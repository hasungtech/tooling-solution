'use client';

// 규격표 인쇄 — 파일을 따로 만들지 않고 브라우저 인쇄(또는 «PDF로 저장»)로 표를 그대로 찍는다.
// 표준 하나만 찍을 때는 그 section에 표시를 달아 인쇄 CSS가 나머지를 숨기게 한다.
import s from './spec.module.css';

export function PrintButton({ label, one }: { label: string; one?: boolean }) {
  return (
    <button
      type="button"
      className={s.printBtn}
      onClick={e => {
        const sec = one ? e.currentTarget.closest('section') : null;
        const body = document.body;
        if (sec) { sec.setAttribute('data-print-only', ''); body.classList.add('print-one'); }
        const done = () => {
          sec?.removeAttribute('data-print-only');
          body.classList.remove('print-one');
          window.removeEventListener('afterprint', done);
        };
        window.addEventListener('afterprint', done);
        window.print();
      }}
    >
      {label}
    </button>
  );
}
