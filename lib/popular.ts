// 자주 찾는 규격 목록 — 홈과 가이드 페이지가 같이 쓴다 (2026-12-02 가이드에도: 잘 색인되는 매체 가이드에서 규격 페이지·치수표로 길)
import type { Lang } from './i18n';

// 자주 찾는 규격 — 서치콘솔에서 클릭이 난 형번 중심(2026-11-30), 치수는 카탈로그에서
export const POPULAR = ['AS568-009', 'AS568-017', 'AS568-026', 'AS568-120', 'AS568-153', 'AS568-157', 'AS568-206', 'AS568-214', 'AS568-216', 'AS568-442', 'P22', 'P155', 'G150', 'S130', '25x2.5', '19x3.55'];
export const POPULAR_H: Record<Lang, string> = {
  en: 'Frequently requested sizes', zh: '常用规格', 'zh-tw': '常用規格', ja: 'よく見られている規格', de: 'Häufig gesuchte Größen', es: 'Medidas más consultadas', fr: 'Tailles les plus demandées',
  pt: 'Medidas mais procuradas', ru: 'Часто запрашиваемые размеры', ar: 'المقاسات الأكثر طلبًا', hi: 'सबसे ज़्यादा पूछे जाने वाले साइज़', id: 'Ukuran yang sering dicari',
  vi: 'Cỡ được tìm nhiều', th: 'ขนาดที่ค้นหาบ่อย', tr: 'Sık aranan ölçüler', it: 'Misure più richieste', pl: 'Najczęściej wyszukiwane rozmiary', ko: '자주 찾는 규격',
};
