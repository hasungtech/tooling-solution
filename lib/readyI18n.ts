// 문의서 «견적 준비» 현황 문구 — 18개 언어 (components/Inquiry.tsx · 2026-11-29 메인 개편)
// 줄마다 견적에 빠진 정보(치수·재질·수량)를 보여 주고, 누르면 AI가 대화로 하나씩 묻는다.
// fill = AI에게 보내는 고객 쪽 메시지(그 언어로). 한국어 단면 치수는 «두께».
import type { Lang } from './i18n';

export interface ReadyDict {
  title: string;
  progress: (ok: number, n: number) => string;
  dims: string;
  mat: string;
  qty: string;
  none: string;
  fillBtn: string;
  fill: string;
  od: string;
}

export const READY_T: Record<Lang, ReadyDict> = {
  en: { title: 'Ready to quote', progress: (o, n) => `${o} of ${n} ready`, dims: 'size', mat: 'compound', qty: 'quantity', none: 'Nothing missing — you can send the quote request.', fillBtn: 'Ask the AI to fill in what is missing', fill: 'Please ask me, one at a time, for the information still missing from my quote list (size, compound, quantity).', od: 'OD' },
  zh: { title: '报价准备', progress: (o, n) => `${n} 项中 ${o} 项已就绪`, dims: '尺寸', mat: '材质', qty: '数量', none: '信息齐全 — 可以发送询价。', fillBtn: '让 AI 补齐缺少的信息', fill: '请逐一询问我询价单中还缺少的信息（尺寸、材质、数量）。', od: '外径' },
  'zh-tw': { title: '報價準備', progress: (o, n) => `${n} 項中 ${o} 項已就緒`, dims: '尺寸', mat: '材質', qty: '數量', none: '資訊齊全 — 可以送出詢價。', fillBtn: '請 AI 補齊缺少的資訊', fill: '請逐一詢問我詢價單中還缺少的資訊（尺寸、材質、數量）。', od: '外徑' },
  ja: { title: '見積もり準備', progress: (o, n) => `${n}件中 ${o}件 準備完了`, dims: '寸法', mat: '材質', qty: '数量', none: '不足はありません — 見積依頼を送れます。', fillBtn: '足りない情報をAIに聞いてもらう', fill: '見積リストにまだ足りない情報（寸法・材質・数量）を、ひとつずつ質問してください。', od: '外径' },
  de: { title: 'Bereit fürs Angebot', progress: (o, n) => `${o} von ${n} bereit`, dims: 'Maß', mat: 'Werkstoff', qty: 'Menge', none: 'Nichts fehlt — Sie können die Anfrage senden.', fillBtn: 'Fehlende Angaben mit der KI ergänzen', fill: 'Bitte fragen Sie mich nacheinander nach den Angaben, die in meiner Anfrageliste noch fehlen (Maß, Werkstoff, Menge).', od: 'AD' },
  es: { title: 'Listo para cotizar', progress: (o, n) => `${o} de ${n} listos`, dims: 'medida', mat: 'material', qty: 'cantidad', none: 'No falta nada — ya puede enviar la solicitud.', fillBtn: 'Pedir a la IA lo que falta', fill: 'Pregúnteme, de uno en uno, los datos que aún faltan en mi lista de cotización (medida, material, cantidad).', od: 'DE' },
  fr: { title: 'Prêt pour le devis', progress: (o, n) => `${o} sur ${n} prêts`, dims: 'dimension', mat: 'matériau', qty: 'quantité', none: 'Rien ne manque — vous pouvez envoyer la demande.', fillBtn: 'Compléter avec l’IA ce qui manque', fill: 'Demandez-moi, un par un, les éléments qui manquent encore dans ma liste de devis (dimension, matériau, quantité).', od: 'DE' },
  pt: { title: 'Pronto para cotar', progress: (o, n) => `${o} de ${n} prontos`, dims: 'medida', mat: 'material', qty: 'quantidade', none: 'Nada faltando — já pode enviar o pedido.', fillBtn: 'Pedir à IA o que falta', fill: 'Pergunte-me, um de cada vez, os dados que ainda faltam na minha lista de cotação (medida, material, quantidade).', od: 'DE' },
  ru: { title: 'Готовность к расчёту', progress: (o, n) => `Готово: ${o} из ${n}`, dims: 'размер', mat: 'материал', qty: 'количество', none: 'Всё заполнено — можно отправить запрос.', fillBtn: 'Дозаполнить с помощью ИИ', fill: 'Пожалуйста, по очереди спросите у меня данные, которых ещё не хватает в моём списке (размер, материал, количество).', od: 'нар. Ø' },
  ar: { title: 'الجاهزية لعرض السعر', progress: (o, n) => `${o} من ${n} جاهزة`, dims: 'المقاس', mat: 'المادة', qty: 'الكمية', none: 'لا ينقص شيء — يمكنك إرسال الطلب.', fillBtn: 'اطلب من الذكاء الاصطناعي استكمال الناقص', fill: 'من فضلك اسألني واحدًا تلو الآخر عن المعلومات الناقصة في قائمة طلب السعر (المقاس، المادة، الكمية).', od: 'القطر الخارجي' },
  hi: { title: 'कोटेशन के लिए तैयारी', progress: (o, n) => `${n} में से ${o} तैयार`, dims: 'साइज़', mat: 'मटीरियल', qty: 'मात्रा', none: 'कुछ भी बाकी नहीं — अब रिक्वेस्ट भेज सकते हैं।', fillBtn: 'बाकी जानकारी AI से भरवाएँ', fill: 'मेरी कोटेशन लिस्ट में जो जानकारी अभी बाकी है (साइज़, मटीरियल, मात्रा), वह एक-एक करके मुझसे पूछिए।', od: 'OD' },
  id: { title: 'Siap untuk penawaran', progress: (o, n) => `${o} dari ${n} siap`, dims: 'ukuran', mat: 'material', qty: 'jumlah', none: 'Tidak ada yang kurang — permintaan bisa dikirim.', fillBtn: 'Minta AI melengkapi yang kurang', fill: 'Tolong tanyakan kepada saya satu per satu informasi yang masih kurang di daftar penawaran saya (ukuran, material, jumlah).', od: 'OD' },
  vi: { title: 'Sẵn sàng báo giá', progress: (o, n) => `${o}/${n} đã sẵn sàng`, dims: 'kích thước', mat: 'vật liệu', qty: 'số lượng', none: 'Không thiếu gì — bạn có thể gửi yêu cầu.', fillBtn: 'Nhờ AI hỏi phần còn thiếu', fill: 'Hãy hỏi tôi lần lượt từng thông tin còn thiếu trong danh sách báo giá (kích thước, vật liệu, số lượng).', od: 'ĐK ngoài' },
  th: { title: 'ความพร้อมสำหรับใบเสนอราคา', progress: (o, n) => `พร้อมแล้ว ${o} จาก ${n}`, dims: 'ขนาด', mat: 'วัสดุ', qty: 'จำนวน', none: 'ข้อมูลครบแล้ว — ส่งคำขอได้เลย', fillBtn: 'ให้ AI ช่วยถามส่วนที่ขาด', fill: 'ช่วยถามข้อมูลที่ยังขาดในรายการขอใบเสนอราคาของฉันทีละข้อ (ขนาด วัสดุ จำนวน)', od: 'OD' },
  tr: { title: 'Teklife hazırlık', progress: (o, n) => `${n} kalemden ${o} hazır`, dims: 'ölçü', mat: 'malzeme', qty: 'adet', none: 'Eksik yok — talebi gönderebilirsiniz.', fillBtn: 'Eksikleri yapay zekâ ile tamamla', fill: 'Teklif listemde hâlâ eksik olan bilgileri (ölçü, malzeme, adet) bana tek tek sorar mısınız?', od: 'DÇ' },
  it: { title: 'Pronto per l’offerta', progress: (o, n) => `${o} su ${n} pronti`, dims: 'misura', mat: 'mescola', qty: 'quantità', none: 'Non manca nulla — puoi inviare la richiesta.', fillBtn: 'Chiedi all’IA ciò che manca', fill: 'Chiedimi, uno alla volta, i dati che mancano ancora nella mia lista di offerta (misura, mescola, quantità).', od: 'DE' },
  pl: { title: 'Gotowość do wyceny', progress: (o, n) => `Gotowe: ${o} z ${n}`, dims: 'wymiar', mat: 'materiał', qty: 'ilość', none: 'Niczego nie brakuje — możesz wysłać zapytanie.', fillBtn: 'Uzupełnij braki z pomocą AI', fill: 'Proszę zapytaj mnie po kolei o dane, których jeszcze brakuje na mojej liście (wymiar, materiał, ilość).', od: 'Ø zewn.' },
  ko: { title: '견적 준비', progress: (o, n) => `${n}개 중 ${o}개 준비됨`, dims: '치수', mat: '재질', qty: '수량', none: '빠진 정보 없음 — 바로 견적 요청할 수 있어요.', fillBtn: '빠진 정보 AI에게 채우기', fill: '문의서에서 견적에 빠진 정보(치수·재질·수량)를 하나씩 물어봐 주세요.', od: '바깥지름' },
};
