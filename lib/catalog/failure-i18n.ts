// 공구 손상 유형 — 언어별 로컬 폴백 문구. 한국어는 원문, 그 밖의 언어는 영어판을 쓴다.
// (AI 경로는 고객 언어로 직접 번역해 답하므로 여기는 API 키가 없을 때만 쓰인다.)
import type { FailureMode } from './types';
import type { Lang } from '../i18n';

export function failureText(mode: FailureMode, lang: Lang): { name: string; cause: string; fix: string } {
  if (lang === 'ko') return { name: mode.name, cause: mode.cause, fix: mode.fix };
  return mode.en;
}
