// 규격 환산 가이드(/guides/convert)의 «AS568 두께 인치 ↔ mm» 표 제목 — 표 머리(in·mm·AS568)는 언어 공통.
// (2026-11-30 · 근거: 서치콘솔 시장 표 TWN «0.056in to mm» 2위·«0.072in to mm» 11위 — 인치 두께를 mm로 찾는 검색)
// 값은 카탈로그 AS568의 두께(mm)에서 계산한다(인치 = mm ÷ 25.4). 한국어 단면 치수는 «두께».
import type { Lang } from './i18n';

export const INCH_T: Record<Lang, { h: string; sub: string; dash: string; count: string }> = {
  en: { h: 'AS568 cross-sections: inch to mm', sub: 'Every AS568 cross-section in inches and millimetres (inch = mm ÷ 25.4), with the dash numbers that use it.', dash: 'Dash numbers', count: 'Sizes' },
  ko: { h: 'AS568 두께: 인치 ↔ mm', sub: 'AS568의 모든 두께를 인치와 mm로(인치 = mm ÷ 25.4), 그 두께를 쓰는 규격 번호와 함께.', dash: '규격 번호', count: '규격 수' },
  ja: { h: 'AS568の線径：インチ ↔ mm', sub: 'AS568のすべての線径をインチとmmで（インチ = mm ÷ 25.4）、その線径を使う呼び番号とともに。', dash: '呼び番号', count: 'サイズ数' },
  zh: { h: 'AS568 线径：英寸 ↔ mm', sub: 'AS568 全部线径的英寸与毫米对照（英寸 = mm ÷ 25.4），并列出使用该线径的编号。', dash: '编号', count: '尺寸数' },
  'zh-tw': { h: 'AS568 線徑：英吋 ↔ mm', sub: 'AS568 全部線徑的英吋與毫米對照（英吋 = mm ÷ 25.4），並列出使用該線徑的編號。', dash: '編號', count: '尺寸數' },
  de: { h: 'AS568-Schnurstärken: Zoll in mm', sub: 'Alle AS568-Schnurstärken in Zoll und Millimetern (Zoll = mm ÷ 25,4) mit den zugehörigen Dash-Nummern.', dash: 'Dash-Nummern', count: 'Größen' },
  es: { h: 'Secciones AS568: pulgadas a mm', sub: 'Todas las secciones AS568 en pulgadas y milímetros (pulgada = mm ÷ 25,4), con los números de medida que las usan.', dash: 'Números', count: 'Medidas' },
  fr: { h: 'Sections AS568 : pouces en mm', sub: 'Toutes les sections AS568 en pouces et en millimètres (pouce = mm ÷ 25,4), avec les références qui les utilisent.', dash: 'Références', count: 'Dimensions' },
  pt: { h: 'Seções AS568: polegadas para mm', sub: 'Todas as seções AS568 em polegadas e milímetros (polegada = mm ÷ 25,4), com os números que as usam.', dash: 'Números', count: 'Medidas' },
  it: { h: 'Corde AS568: pollici in mm', sub: 'Tutte le corde AS568 in pollici e millimetri (pollice = mm ÷ 25,4), con i numeri di misura che le usano.', dash: 'Numeri', count: 'Misure' },
  pl: { h: 'Przekroje AS568: cale na mm', sub: 'Wszystkie przekroje AS568 w calach i milimetrach (cal = mm ÷ 25,4) z numerami rozmiarów, które ich używają.', dash: 'Numery', count: 'Rozmiary' },
  ru: { h: 'Сечения AS568: дюймы в мм', sub: 'Все сечения AS568 в дюймах и миллиметрах (дюйм = мм ÷ 25,4) с номерами размеров.', dash: 'Номера', count: 'Размеров' },
  tr: { h: 'AS568 kesitleri: inç → mm', sub: 'Tüm AS568 kesitleri inç ve milimetre olarak (inç = mm ÷ 25,4), bu kesiti kullanan numaralarla.', dash: 'Numaralar', count: 'Ölçü' },
  vi: { h: 'Tiết diện AS568: inch sang mm', sub: 'Mọi tiết diện AS568 theo inch và milimét (inch = mm ÷ 25,4), kèm các mã dùng tiết diện đó.', dash: 'Mã số', count: 'Số kích thước' },
  id: { h: 'Penampang AS568: inci ke mm', sub: 'Semua penampang AS568 dalam inci dan milimeter (inci = mm ÷ 25,4), beserta nomor ukuran yang memakainya.', dash: 'Nomor', count: 'Ukuran' },
  th: { h: 'หน้าตัด AS568: นิ้ว ↔ มม.', sub: 'หน้าตัด AS568 ทั้งหมดเป็นนิ้วและมิลลิเมตร (นิ้ว = มม. ÷ 25.4) พร้อมเบอร์ที่ใช้หน้าตัดนั้น', dash: 'เบอร์', count: 'จำนวนขนาด' },
  hi: { h: 'AS568 क्रॉस-सेक्शन: इंच से mm', sub: 'सभी AS568 क्रॉस-सेक्शन इंच और मिलीमीटर में (इंच = mm ÷ 25.4), उन्हें उपयोग करने वाले डैश नंबरों के साथ।', dash: 'डैश नंबर', count: 'साइज़' },
  ar: { h: 'مقاطع AS568: من البوصة إلى mm', sub: 'جميع مقاطع AS568 بالبوصة والمليمتر (البوصة = mm ÷ 25.4) مع أرقام المقاسات التي تستخدمها.', dash: 'الأرقام', count: 'المقاسات' },
};
