// 규격 목록 링크 이름 — 클라이언트(Footer)에서도 쓰는 가벼운 표 (전체 문구는 lib/specI18n.ts)
import type { Lang } from '@/lib/i18n';

export const SIZES_LABEL: Record<Lang, string> = {
  "en": "O-ring sizes",
  "zh": "O型圈规格",
  'zh-tw': "O型環規格",
  "ja": "Oリング規格一覧",
  "de": "O-Ring-Größen",
  "es": "Medidas de juntas tóricas",
  "fr": "Dimensions de joints toriques",
  "pt": "Medidas de O-ring",
  "ru": "Размеры колец",
  "ar": "مقاسات حلقات O-ring",
  "hi": "O-ring साइज़",
  "id": "Ukuran O-ring",
  "vi": "Kích thước O-ring",
  "th": "ขนาดโอริง",
  "tr": "O-ring ölçüleri",
  "it": "Misure O-ring",
  "pl": "Rozmiary o-ringów",
  "ko": "오링 규격"
};

export const sizesHref = (lang: Lang): string => `${lang === 'en' ? '' : `/${lang}`}/o-ring`;
