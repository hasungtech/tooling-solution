// 가이드 허브 사전 모음 — 18개 언어 (lib/hub/<lang>.ts). 구조는 tests/hardening.test.ts가 영어와 대조한다.
import type { Lang } from '@/lib/i18n';
import { ar } from './ar';
import { de } from './de';
import { en } from './en';
import { es } from './es';
import { fr } from './fr';
import { hi } from './hi';
import { id } from './id';
import { it } from './it';
import { ja } from './ja';
import { ko } from './ko';
import { pl } from './pl';
import { pt } from './pt';
import { ru } from './ru';
import { th } from './th';
import { tr } from './tr';
import type { HubDict } from './types';
import { vi } from './vi';
import { zhTw } from './zh-tw';
import { zh } from './zh';

const HUB: Record<Lang, HubDict> = { en, zh, 'zh-tw': zhTw, ja, de, es, fr, pt, ru, ar, hi, id, vi, th, tr, it, pl, ko };

export const hubT = (lang: Lang): HubDict => HUB[lang] ?? en;
export { fmt } from './types';
export type { HubDict } from './types';
