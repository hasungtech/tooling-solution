// 1단계 미공개 언어 — 공구 번역 전까지 영어 사전을 그대로 쓴다 (lib/i18n.ts LANGS에 없으므로 주소가 만들어지지 않는다).
import { en } from './en';
import type { Dict } from './types';

export const id: Dict = { ...en, lang: 'id', langName: 'Bahasa Indonesia' };
