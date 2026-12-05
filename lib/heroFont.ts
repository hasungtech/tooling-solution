// 첫 화면 제목 서체 — 로고(가는 필기체)와 어울리는 가는 바탕·명조 계열 (2026-11-29 대표 결정: 고운바탕)
// 파일은 public/fonts/hero/ — 제목 문구(lib/locales의 h1a·h1b)에 든 글자만 담았다. 문구를 바꾸면 파일도 다시 받아야 한다.
import type { Lang } from './i18n';

type Key = 'batang' | 'ru' | 'ja' | 'zh' | 'zhtw' | 'ar' | 'hi' | 'th';
const BY_LANG: Partial<Record<Lang, Key>> = { ru: 'ru', ja: 'ja', zh: 'zh', 'zh-tw': 'zhtw', ar: 'ar', hi: 'hi', th: 'th' };
const WEIGHT: Record<Key, number> = { batang: 400, ru: 300, ja: 400, zh: 300, zhtw: 300, ar: 400, hi: 300, th: 300 };
const FALLBACK: Record<Key, string> = {
  batang: "'Gowun Batang', 'Nanum Myeongjo', 'Noto Serif KR', Georgia, serif",
  ru: 'Georgia, serif', ja: "'Hiragino Mincho ProN', 'Yu Mincho', serif", zh: "'Songti SC', serif", zhtw: "'Songti TC', serif",
  ar: "'Noto Naskh Arabic', serif", hi: "'Noto Serif Devanagari', serif", th: "'Noto Serif Thai', serif",
};

export function heroFont(lang: Lang): { family: string; weight: number; file: string } {
  const k = BY_LANG[lang] ?? 'batang';
  return { family: `'ORS Hero ${k}', ${FALLBACK[k]}`, weight: WEIGHT[k], file: `/fonts/hero/${k}.woff2` };
}
