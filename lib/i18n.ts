// 다국어 사전 레지스트리 — 언어별 본문은 lib/locales/<code>.ts, 스키마는 lib/locales/types.ts.
// «키워드» 마크는 렌더 시 오렌지 볼드로 파싱된다 (segs 참고).
//
// 2026-10-28 결정: 수출 전용 사이트. 영어가 대표 주소(/), 나머지 17개 언어는 /<code>.
// 한국어(/ko)는 운영 확인용으로 당분간 유지하며 제거 시점은 별도 지시.
// 언어를 빼려면 이 파일의 LANGS와 T에서 한 줄씩 지우면 된다.

import type { Dict } from './locales/types';
import { en } from './locales/en';
import { zh } from './locales/zh';
import { zhTw } from './locales/zh-tw';
import { ja } from './locales/ja';
import { de } from './locales/de';
import { es } from './locales/es';
import { fr } from './locales/fr';
import { pt } from './locales/pt';
import { ru } from './locales/ru';
import { ar } from './locales/ar';
import { hi } from './locales/hi';
import { id } from './locales/id';
import { vi } from './locales/vi';
import { th } from './locales/th';
import { tr } from './locales/tr';
import { it } from './locales/it';
import { pl } from './locales/pl';
import { ko } from './locales/ko';

export type { Dict, AdviceEntry } from './locales/types';

/** URL 코드 = 사전 키. 순서는 언어 메뉴 순서(시장 비중순, 영어 먼저). */
/** 사전이 있는 전체 언어 (타입용) */
export const ALL_LANGS = ['en', 'zh', 'zh-tw', 'ja', 'de', 'es', 'fr', 'pt', 'ru', 'ar', 'hi', 'id', 'vi', 'th', 'tr', 'it', 'pl', 'ko'] as const;
export type Lang = (typeof ALL_LANGS)[number];
/** 공개 중인 언어 — Tooling Solution 1단계: 영어·중국어·일본어·한국어. 나머지 14개는 공구 번역 완료 후 여기에 추가. */
export const LANGS: readonly Lang[] = ['en', 'zh', 'ja', 'ko'];
export const DEFAULT_LANG: Lang = 'en';

export const isLang = (v: unknown): v is Lang => typeof v === 'string' && (LANGS as readonly string[]).includes(v);

/** 담당자(한국 공장)용 언어 이름 — 티켓 알림에 "고객 언어: 독일어 (de)"로 찍힌다 */
export const LANG_NAMES_KO: Record<Lang, string> = {
  en: '영어', zh: '중국어(간체)', 'zh-tw': '중국어(번체)', ja: '일본어', de: '독일어', es: '스페인어', fr: '프랑스어',
  pt: '포르투갈어', ru: '러시아어', ar: '아랍어', hi: '힌디어', id: '인도네시아어', vi: '베트남어', th: '태국어',
  tr: '터키어', it: '이탈리아어', pl: '폴란드어', ko: '한국어',
};

export const T: Record<Lang, Dict> = {
  en, zh, 'zh-tw': zhTw, ja, de, es, fr, pt, ru, ar, hi, id, vi, th, tr, it, pl, ko,
};

// «강조» 세그먼트 파싱 — 응답 라인 내 «키워드»는 오렌지 700 볼드로 렌더된다.
export interface Seg {
  tx: string;
  em: boolean;
}

export function segs(str: string): Seg[] {
  const parts = String(str).split('«');
  const out: Seg[] = [];
  parts.forEach((p, i) => {
    if (i === 0) {
      if (p) out.push({ tx: p, em: false });
      return;
    }
    const j = p.indexOf('»');
    if (j < 0) {
      out.push({ tx: p, em: false });
      return;
    }
    out.push({ tx: p.slice(0, j), em: true });
    if (p.slice(j + 1)) out.push({ tx: p.slice(j + 1), em: false });
  });
  return out;
}

export function plain(str: string): string {
  return String(str).replace(/[«»]/g, '');
}
