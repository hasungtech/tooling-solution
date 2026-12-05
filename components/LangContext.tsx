'use client';

import { createContext, useContext, useEffect, useMemo } from 'react';
import { T, type Dict, type Lang } from '@/lib/i18n';
import { LANG_META } from '@/app/site';

interface LangValue {
  lang: Lang;
  t: Dict;
  dir: 'ltr' | 'rtl';
}

const Ctx = createContext<LangValue | null>(null);

/**
 * 언어는 «URL이 단일 출처»다 (/ = en, /de, /ja, … 18개).
 *
 * 브라우저 언어로 화면만 바꾸던 방식을 쓰지 않는 이유: 주소는 그대로인데 내용만
 * 달라지면 검색엔진이 각 언어판을 별도 페이지로 인식하지 못하고, 공유된 링크가
 * 받는 사람에 따라 다른 언어로 열린다. 언어 전환은 Header의 메뉴로 이동한다.
 */
export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  // <html lang>·dir 갱신 — 글꼴 스택 선택, 아랍어 오른쪽→왼쪽 배치, 보조기술 발음에 쓰인다.
  // (첫 페인트 전에는 layout의 인라인 스크립트가 같은 값을 먼저 넣는다)
  useEffect(() => {
    document.documentElement.lang = LANG_META[lang].htmlLang;
    document.documentElement.dir = LANG_META[lang].dir;
  }, [lang]);

  const value = useMemo<LangValue>(() => ({ lang, t: T[lang], dir: LANG_META[lang].dir }), [lang]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLang(): LangValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useLang must be used inside <LangProvider>');
  return v;
}
