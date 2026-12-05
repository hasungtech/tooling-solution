// 문단 끝 붙이기 — 마지막 줄에 한 낱말(태국어·일본어·중국어는 몇 글자)만 떨어지지 않게 끝부분을 한 덩어리로 묶는다 (2026-11-30)
import type { ReactNode } from 'react';

const NO_SPACE = /[฀-๿぀-ヿ一-鿿]/;

export function glueTail(text: ReactNode, tail = 10): ReactNode {
  if (typeof text !== 'string') return text;
  const t = text.trimEnd();
  if (t.length < tail + 6) return text;
  // 띄어쓰기 없는 문자(태국어·일본어·중국어)로 끝나면 끝 몇 글자를 줄바꿈 없이
  if (NO_SPACE.test(t.slice(-tail))) {
    return <>{t.slice(0, -tail)}<span style={{ whiteSpace: 'nowrap' }}>{t.slice(-tail)}</span></>;
  }
  // 띄어쓰는 언어는 마지막 낱말을 앞 낱말과 붙인다 (NBSP)
  const i = t.lastIndexOf(' ');
  return i > 0 && t.length - i <= 14 ? t.slice(0, i) + ' ' + t.slice(i + 1) : text;
}
