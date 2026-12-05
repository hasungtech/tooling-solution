// 문의서(견적 목록) 화면 문구 — 18개 언어. (lib/inquiry.ts · components/Inquiry*.tsx)
// 각 언어는 그 시장 구매 담당자의 표현으로. 가격·납기·재고 숫자는 넣지 않는다. 한국어 단면 치수는 «두께».

import { FACTS } from './facts';
import type { Lang } from './i18n';
import type { LineStatus } from './inquiry';

export interface InqDict {
  title: string;
  empty: string;
  hint: string;
  st: Record<LineStatus, string>;
  notSet: string;
  part: string;
  dims: string;
  mat: string;
  qty: string;
  include: string;
  addToQuote: string;
  inQuote: string;
  remove: string;
  clear: string;
  added: string;
  updated: string;
  removed: string;
  tabChat: string;
  tabInq: string;
  summary: (q: number, c: number, x: number) => string;
  sendTitle: (n: number) => string;
  next: string;
  next1: string;
  next2: string;
  next3: string;
  view: string;
  addPage: string;
  matOpt: string;
  qtyOpt: string;
  addedPage: (n: number) => string;
  review: string;
  bar: (n: number) => string;
  open: string;
  hide: string;
  intro: (n: number) => string;
  escHint: string;
}

const join = (parts: (string | false)[]) => parts.filter(Boolean).join(' · ');

const en: InqDict = {
  title: 'Your inquiry',
  empty: 'Paste part numbers, sizes or a list in the chat — or add sizes from any size page. They collect here.',
  hint: 'Tick the lines you want quoted. A blank compound or quantity is fine — we ask by email.',
  st: { quote: 'To quote', question: 'Question only', check: 'Engineer check' },
  notSet: 'not set', part: 'Part', dims: 'ID × CS mm', mat: 'Compound', qty: 'Qty',
  include: 'Include in quote', addToQuote: '+ Add to quote', inQuote: 'In quote', remove: 'Remove', clear: 'Clear list',
  added: 'Added', updated: 'Updated', removed: 'Removed',
  tabChat: 'Chat', tabInq: 'Inquiry',
  summary: (q, c, x) => join([q > 0 && `${q} to quote`, c > 0 && `${c} engineer check`, x > 0 && `${x} question only`]),
  sendTitle: n => (n ? `Send ${n} line${n > 1 ? 's' : ''} for a quote` : 'Send your question to an engineer'),
  next: 'What happens next',
  next1: 'An engineer checks size and compound — and asks if anything is missing.',
  next2: 'You get price and lead time by email. Reply to add more sizes.',
  next3: `Invoice, then bank transfer (T/T). ${FACTS.incoterm} Korea — freight quoted on request.`,
  view: 'View inquiry →', addPage: '+ Add to inquiry', matOpt: 'Compound (optional)', qtyOpt: 'Qty (optional)',
  addedPage: n => `Added · ${n} line${n > 1 ? 's' : ''} in your inquiry`, review: 'Review & send →',
  bar: n => `Your inquiry · ${n}`, open: 'Open', hide: 'Hide',
  intro: n => `Your inquiry has ${n} line${n > 1 ? 's' : ''}. Paste more sizes or ask anything — then send.`,
  escHint: 'An engineer will check this. It goes along when you send your inquiry.',
};

const de: InqDict = {
  title: 'Ihre Anfrage',
  empty: 'Teilenummern, Maße oder eine Liste in den Chat einfügen – oder Größen auf jeder Größenseite hinzufügen. Sie werden hier gesammelt.',
  hint: 'Haken Sie die Positionen an, die angeboten werden sollen. Werkstoff oder Menge dürfen leer bleiben – wir fragen per E-Mail nach.',
  st: { quote: 'Angebot', question: 'Nur Frage', check: 'Prüfung durch Techniker' },
  notSet: 'offen', part: 'Teil', dims: 'ID × Schnur mm', mat: 'Werkstoff', qty: 'Menge',
  include: 'Ins Angebot aufnehmen', addToQuote: '+ Ins Angebot', inQuote: 'Im Angebot', remove: 'Entfernen', clear: 'Liste leeren',
  added: 'Hinzugefügt', updated: 'Geändert', removed: 'Entfernt',
  tabChat: 'Chat', tabInq: 'Anfrage',
  summary: (q, c, x) => join([q > 0 && `${q} fürs Angebot`, c > 0 && `${c} zur Prüfung`, x > 0 && `${x} nur Frage`]),
  sendTitle: n => (n ? `${n} Position${n > 1 ? 'en' : ''} zur Angebotserstellung senden` : 'Frage an einen Techniker senden'),
  next: 'So geht es weiter',
  next1: 'Ein Techniker prüft Größe und Werkstoff – und fragt nach, falls etwas fehlt.',
  next2: 'Sie erhalten Preis und Lieferzeit per E-Mail. Weitere Größen einfach per Antwort ergänzen.',
  next3: `Rechnung, dann Überweisung (T/T). ${FACTS.incoterm} Korea – Fracht auf Anfrage.`,
  view: 'Anfrage ansehen →', addPage: '+ Zur Anfrage', matOpt: 'Werkstoff (optional)', qtyOpt: 'Menge (optional)',
  addedPage: n => `Hinzugefügt · ${n} Position${n > 1 ? 'en' : ''} in Ihrer Anfrage`, review: 'Prüfen & senden →',
  bar: n => `Ihre Anfrage · ${n}`, open: 'Öffnen', hide: 'Ausblenden',
  intro: n => `Ihre Anfrage enthält ${n} Position${n > 1 ? 'en' : ''}. Weitere Größen einfügen oder Fragen stellen – dann senden.`,
  escHint: 'Ein Techniker prüft das. Es wird mit Ihrer Anfrage gesendet.',
};

const es: InqDict = {
  title: 'Su solicitud',
  empty: 'Pegue referencias, medidas o una lista en el chat, o añada medidas desde cualquier página de medidas. Se reúnen aquí.',
  hint: 'Marque las líneas que desea cotizar. Puede dejar el compuesto o la cantidad en blanco: se lo preguntamos por correo.',
  st: { quote: 'Para cotizar', question: 'Solo consulta', check: 'Revisión técnica' },
  notSet: 'sin definir', part: 'Pieza', dims: 'DI × sección mm', mat: 'Compuesto', qty: 'Cant.',
  include: 'Incluir en la cotización', addToQuote: '+ Cotizar', inQuote: 'En cotización', remove: 'Quitar', clear: 'Vaciar lista',
  added: 'Añadido', updated: 'Actualizado', removed: 'Quitado',
  tabChat: 'Chat', tabInq: 'Solicitud',
  summary: (q, c, x) => join([q > 0 && `${q} para cotizar`, c > 0 && `${c} en revisión`, x > 0 && `${x} solo consulta`]),
  sendTitle: n => (n ? `Enviar ${n} línea${n > 1 ? 's' : ''} para cotización` : 'Enviar su consulta a un ingeniero'),
  next: 'Qué pasa después',
  next1: 'Un ingeniero revisa la medida y el compuesto, y le pregunta si falta algo.',
  next2: 'Recibe precio y plazo de entrega por correo. Responda para añadir más medidas.',
  next3: `Factura y luego transferencia (T/T). ${FACTS.incoterm} Corea; flete cotizado a pedido.`,
  view: 'Ver solicitud →', addPage: '+ Añadir a la solicitud', matOpt: 'Compuesto (opcional)', qtyOpt: 'Cant. (opcional)',
  addedPage: n => `Añadido · ${n} línea${n > 1 ? 's' : ''} en su solicitud`, review: 'Revisar y enviar →',
  bar: n => `Su solicitud · ${n}`, open: 'Abrir', hide: 'Ocultar',
  intro: n => `Su solicitud tiene ${n} línea${n > 1 ? 's' : ''}. Pegue más medidas o pregunte lo que necesite, y envíe.`,
  escHint: 'Un ingeniero lo revisará. Se envía junto con su solicitud.',
};

const fr: InqDict = {
  title: 'Votre demande',
  empty: 'Collez des références, des dimensions ou une liste dans le chat, ou ajoutez des dimensions depuis n’importe quelle page. Tout se regroupe ici.',
  hint: 'Cochez les lignes à chiffrer. Matière ou quantité peuvent rester vides : nous vous les demanderons par e-mail.',
  st: { quote: 'À chiffrer', question: 'Question seule', check: 'Vérification technique' },
  notSet: 'à préciser', part: 'Article', dims: 'DI × tore mm', mat: 'Matière', qty: 'Qté',
  include: 'Inclure dans le devis', addToQuote: '+ Ajouter au devis', inQuote: 'Dans le devis', remove: 'Retirer', clear: 'Vider la liste',
  added: 'Ajouté', updated: 'Modifié', removed: 'Retiré',
  tabChat: 'Chat', tabInq: 'Demande',
  summary: (q, c, x) => join([q > 0 && `${q} à chiffrer`, c > 0 && `${c} à vérifier`, x > 0 && `${x} question${x > 1 ? 's' : ''}`]),
  sendTitle: n => (n ? `Envoyer ${n} ligne${n > 1 ? 's' : ''} pour devis` : 'Envoyer votre question à un ingénieur'),
  next: 'Et ensuite',
  next1: 'Un ingénieur vérifie la dimension et la matière, et vous demande ce qui manque.',
  next2: 'Vous recevez prix et délai par e-mail. Répondez pour ajouter d’autres dimensions.',
  next3: `Facture, puis virement (T/T). ${FACTS.incoterm} Corée ; transport chiffré sur demande.`,
  view: 'Voir la demande →', addPage: '+ Ajouter à la demande', matOpt: 'Matière (facultatif)', qtyOpt: 'Qté (facultatif)',
  addedPage: n => `Ajouté · ${n} ligne${n > 1 ? 's' : ''} dans votre demande`, review: 'Vérifier et envoyer →',
  bar: n => `Votre demande · ${n}`, open: 'Ouvrir', hide: 'Masquer',
  intro: n => `Votre demande contient ${n} ligne${n > 1 ? 's' : ''}. Collez d’autres dimensions ou posez vos questions, puis envoyez.`,
  escHint: 'Un ingénieur va vérifier ce point. Il part avec votre demande.',
};

const pt: InqDict = {
  title: 'Sua solicitação',
  empty: 'Cole códigos, medidas ou uma lista no chat, ou adicione medidas em qualquer página de medidas. Tudo fica reunido aqui.',
  hint: 'Marque as linhas que deseja cotar. Material ou quantidade podem ficar em branco — perguntamos por e-mail.',
  st: { quote: 'Para cotação', question: 'Só dúvida', check: 'Análise técnica' },
  notSet: 'a definir', part: 'Item', dims: 'DI × seção mm', mat: 'Material', qty: 'Qtd.',
  include: 'Incluir na cotação', addToQuote: '+ Cotar', inQuote: 'Na cotação', remove: 'Remover', clear: 'Limpar lista',
  added: 'Adicionado', updated: 'Atualizado', removed: 'Removido',
  tabChat: 'Chat', tabInq: 'Solicitação',
  summary: (q, c, x) => join([q > 0 && `${q} para cotação`, c > 0 && `${c} em análise`, x > 0 && `${x} só dúvida`]),
  sendTitle: n => (n ? `Enviar ${n} linha${n > 1 ? 's' : ''} para cotação` : 'Enviar sua dúvida a um engenheiro'),
  next: 'Próximos passos',
  next1: 'Um engenheiro confere medida e material — e pergunta se faltar algo.',
  next2: 'Você recebe preço e prazo por e-mail. Responda para incluir mais medidas.',
  next3: `Fatura e depois transferência (T/T). ${FACTS.incoterm} Coreia — frete cotado sob consulta.`,
  view: 'Ver solicitação →', addPage: '+ Adicionar à solicitação', matOpt: 'Material (opcional)', qtyOpt: 'Qtd. (opcional)',
  addedPage: n => `Adicionado · ${n} linha${n > 1 ? 's' : ''} na sua solicitação`, review: 'Revisar e enviar →',
  bar: n => `Sua solicitação · ${n}`, open: 'Abrir', hide: 'Ocultar',
  intro: n => `Sua solicitação tem ${n} linha${n > 1 ? 's' : ''}. Cole mais medidas ou pergunte o que precisar — depois envie.`,
  escHint: 'Um engenheiro vai verificar isto. Segue junto com a sua solicitação.',
};

const it: InqDict = {
  title: 'La tua richiesta',
  empty: 'Incolla codici, misure o un elenco nella chat, oppure aggiungi misure da qualsiasi pagina misure. Si raccolgono qui.',
  hint: 'Spunta le righe da quotare. Mescola o quantità possono restare vuote: te le chiediamo via e-mail.',
  st: { quote: 'Da quotare', question: 'Solo domanda', check: 'Verifica tecnica' },
  notSet: 'da definire', part: 'Articolo', dims: 'DI × corda mm', mat: 'Mescola', qty: 'Q.tà',
  include: 'Includi nell’offerta', addToQuote: '+ Quota', inQuote: 'In offerta', remove: 'Rimuovi', clear: 'Svuota elenco',
  added: 'Aggiunto', updated: 'Aggiornato', removed: 'Rimosso',
  tabChat: 'Chat', tabInq: 'Richiesta',
  summary: (q, c, x) => join([q > 0 && `${q} da quotare`, c > 0 && `${c} da verificare`, x > 0 && `${x} solo domanda`]),
  sendTitle: n => (n ? `Invia ${n} rig${n > 1 ? 'he' : 'a'} per offerta` : 'Invia la tua domanda a un tecnico'),
  next: 'Cosa succede ora',
  next1: 'Un tecnico controlla misura e mescola e ti chiede ciò che manca.',
  next2: 'Ricevi prezzo e tempi di consegna via e-mail. Rispondi per aggiungere altre misure.',
  next3: `Fattura, poi bonifico (T/T). ${FACTS.incoterm} Corea — trasporto quotato su richiesta.`,
  view: 'Vedi richiesta →', addPage: '+ Aggiungi alla richiesta', matOpt: 'Mescola (facoltativa)', qtyOpt: 'Q.tà (facoltativa)',
  addedPage: n => `Aggiunto · ${n} rig${n > 1 ? 'he' : 'a'} nella richiesta`, review: 'Controlla e invia →',
  bar: n => `La tua richiesta · ${n}`, open: 'Apri', hide: 'Nascondi',
  intro: n => `La richiesta ha ${n} rig${n > 1 ? 'he' : 'a'}. Incolla altre misure o chiedi pure, poi invia.`,
  escHint: 'Un tecnico lo verificherà. Parte insieme alla tua richiesta.',
};

const pl: InqDict = {
  title: 'Twoje zapytanie',
  empty: 'Wklej numery części, wymiary lub listę na czacie albo dodaj rozmiary z dowolnej strony rozmiarów. Zbierają się tutaj.',
  hint: 'Zaznacz pozycje do wyceny. Materiał lub ilość mogą zostać puste — dopytamy e-mailem.',
  st: { quote: 'Do wyceny', question: 'Tylko pytanie', check: 'Weryfikacja techniczna' },
  notSet: 'do ustalenia', part: 'Pozycja', dims: 'ID × przekrój mm', mat: 'Materiał', qty: 'Ilość',
  include: 'Uwzględnij w wycenie', addToQuote: '+ Do wyceny', inQuote: 'W wycenie', remove: 'Usuń', clear: 'Wyczyść listę',
  added: 'Dodano', updated: 'Zmieniono', removed: 'Usunięto',
  tabChat: 'Czat', tabInq: 'Zapytanie',
  summary: (q, c, x) => join([q > 0 && `${q} do wyceny`, c > 0 && `${c} do weryfikacji`, x > 0 && `${x} tylko pytanie`]),
  sendTitle: n => (n ? `Wyślij pozycje do wyceny (${n})` : 'Wyślij pytanie do inżyniera'),
  next: 'Co dalej',
  next1: 'Inżynier sprawdza rozmiar i materiał — i dopyta, jeśli czegoś brakuje.',
  next2: 'Cenę i termin dostawy otrzymasz e-mailem. Odpowiedz, aby dodać kolejne rozmiary.',
  next3: `Faktura, potem przelew (T/T). ${FACTS.incoterm} Korea — transport wyceniamy na życzenie.`,
  view: 'Zobacz zapytanie →', addPage: '+ Dodaj do zapytania', matOpt: 'Materiał (opcjonalnie)', qtyOpt: 'Ilość (opcjonalnie)',
  addedPage: n => `Dodano · pozycji w zapytaniu: ${n}`, review: 'Sprawdź i wyślij →',
  bar: n => `Twoje zapytanie · ${n}`, open: 'Otwórz', hide: 'Ukryj',
  intro: n => `Zapytanie ma pozycji: ${n}. Wklej kolejne rozmiary lub zadaj pytanie — potem wyślij.`,
  escHint: 'Inżynier to sprawdzi. Zostanie wysłane razem z zapytaniem.',
};

const tr: InqDict = {
  title: 'Talebiniz',
  empty: 'Parça numaralarını, ölçüleri veya listeyi sohbete yapıştırın ya da herhangi bir ölçü sayfasından ekleyin. Hepsi burada toplanır.',
  hint: 'Teklif istediğiniz satırları işaretleyin. Malzeme veya adet boş kalabilir — e-postayla sorarız.',
  st: { quote: 'Teklif', question: 'Sadece soru', check: 'Mühendis kontrolü' },
  notSet: 'belirtilmedi', part: 'Parça', dims: 'İç çap × kesit mm', mat: 'Malzeme', qty: 'Adet',
  include: 'Teklife ekle', addToQuote: '+ Teklife ekle', inQuote: 'Teklifte', remove: 'Kaldır', clear: 'Listeyi temizle',
  added: 'Eklendi', updated: 'Güncellendi', removed: 'Kaldırıldı',
  tabChat: 'Sohbet', tabInq: 'Talep',
  summary: (q, c, x) => join([q > 0 && `${q} teklif`, c > 0 && `${c} kontrol`, x > 0 && `${x} sadece soru`]),
  sendTitle: n => (n ? `${n} satırı teklif için gönder` : 'Sorunuzu bir mühendise gönderin'),
  next: 'Sonraki adımlar',
  next1: 'Bir mühendis ölçü ve malzemeyi kontrol eder, eksik varsa sorar.',
  next2: 'Fiyat ve teslim süresi e-postayla gelir. Başka ölçü eklemek için yanıtlamanız yeterli.',
  next3: `Proforma fatura, ardından havale (T/T). ${FACTS.incoterm} Kore — navlun talep üzerine.`,
  view: 'Talebi gör →', addPage: '+ Talebe ekle', matOpt: 'Malzeme (isteğe bağlı)', qtyOpt: 'Adet (isteğe bağlı)',
  addedPage: n => `Eklendi · talebinizde ${n} satır`, review: 'Kontrol et ve gönder →',
  bar: n => `Talebiniz · ${n}`, open: 'Aç', hide: 'Gizle',
  intro: n => `Talebinizde ${n} satır var. Başka ölçü yapıştırın ya da soru sorun — sonra gönderin.`,
  escHint: 'Bir mühendis bunu kontrol edecek. Talebinizle birlikte gönderilir.',
};

const ru: InqDict = {
  title: 'Ваш запрос',
  empty: 'Вставьте артикулы, размеры или список в чат — или добавляйте размеры с любой страницы размеров. Всё собирается здесь.',
  hint: 'Отметьте позиции для КП. Материал или количество можно не указывать — уточним по почте.',
  st: { quote: 'В КП', question: 'Только вопрос', check: 'Проверка инженером' },
  notSet: 'не указано', part: 'Позиция', dims: 'd × сечение, мм', mat: 'Материал', qty: 'Кол-во',
  include: 'Включить в КП', addToQuote: '+ В КП', inQuote: 'В КП', remove: 'Убрать', clear: 'Очистить список',
  added: 'Добавлено', updated: 'Изменено', removed: 'Убрано',
  tabChat: 'Чат', tabInq: 'Запрос',
  summary: (q, c, x) => join([q > 0 && `в КП: ${q}`, c > 0 && `на проверку: ${c}`, x > 0 && `вопросы: ${x}`]),
  sendTitle: n => (n ? `Отправить позиции на КП (${n})` : 'Отправить вопрос инженеру'),
  next: 'Что дальше',
  next1: 'Инженер проверит размер и материал и уточнит, если чего-то не хватает.',
  next2: 'Цену и срок поставки пришлём по почте. Ответьте на письмо, чтобы добавить размеры.',
  next3: `Инвойс, затем банковский перевод (T/T). ${FACTS.incoterm} Корея — доставку рассчитаем по запросу.`,
  view: 'Открыть запрос →', addPage: '+ В запрос', matOpt: 'Материал (необязательно)', qtyOpt: 'Кол-во (необязательно)',
  addedPage: n => `Добавлено · позиций в запросе: ${n}`, review: 'Проверить и отправить →',
  bar: n => `Ваш запрос · ${n}`, open: 'Открыть', hide: 'Скрыть',
  intro: n => `В запросе позиций: ${n}. Вставьте ещё размеры или задайте вопрос — затем отправьте.`,
  escHint: 'Инженер это проверит. Уйдёт вместе с вашим запросом.',
};

const ja: InqDict = {
  title: 'お問い合わせリスト',
  empty: '品番・寸法・一覧をチャットに貼り付けるか、各サイズページから追加してください。ここにまとまります。',
  hint: '見積に含める行にチェックを入れてください。材質や数量は空欄でも構いません（メールで確認します）。',
  st: { quote: '見積対象', question: '質問のみ', check: '技術確認' },
  notSet: '未定', part: '品番', dims: '内径 × 太さ mm', mat: '材質', qty: '数量',
  include: '見積に含める', addToQuote: '＋ 見積に追加', inQuote: '見積対象', remove: '削除', clear: 'リストを空にする',
  added: '追加', updated: '変更', removed: '削除',
  tabChat: 'チャット', tabInq: 'リスト',
  summary: (q, c, x) => join([q > 0 && `見積 ${q}`, c > 0 && `技術確認 ${c}`, x > 0 && `質問のみ ${x}`]),
  sendTitle: n => (n ? `${n}件を見積依頼として送信` : '技術者に質問を送信'),
  next: 'このあとの流れ',
  next1: '技術者がサイズと材質を確認し、不足があればお問い合わせします。',
  next2: '価格と納期をメールでお送りします。サイズの追加はそのメールへの返信で。',
  next3: `請求書発行後、銀行送金（T/T）。${FACTS.incoterm}（韓国工場渡し）、輸送はご要望に応じて見積。`,
  view: 'リストを見る →', addPage: '＋ リストに追加', matOpt: '材質（任意）', qtyOpt: '数量（任意）',
  addedPage: n => `追加しました · リスト ${n}件`, review: '確認して送信 →',
  bar: n => `お問い合わせリスト · ${n}`, open: '開く', hide: '隠す',
  intro: n => `リストに${n}件あります。サイズの追加や質問もどうぞ。最後に送信してください。`,
  escHint: '技術者が確認します。リストと一緒に送信されます。',
};

const zh: InqDict = {
  title: '询价清单',
  empty: '在对话中粘贴型号、尺寸或清单，或在任意规格页添加。都会汇总在这里。',
  hint: '勾选需要报价的行。材质或数量可以留空——我们会邮件确认。',
  st: { quote: '报价', question: '仅咨询', check: '工程师确认' },
  notSet: '待定', part: '型号', dims: '内径 × 线径 mm', mat: '材质', qty: '数量',
  include: '加入报价', addToQuote: '+ 加入报价', inQuote: '已加入报价', remove: '删除', clear: '清空清单',
  added: '已添加', updated: '已修改', removed: '已删除',
  tabChat: '对话', tabInq: '清单',
  summary: (q, c, x) => join([q > 0 && `报价 ${q}`, c > 0 && `待确认 ${c}`, x > 0 && `仅咨询 ${x}`]),
  sendTitle: n => (n ? `提交 ${n} 项询价` : '把问题发给工程师'),
  next: '接下来',
  next1: '工程师核对规格和材质，缺少信息会与您确认。',
  next2: '价格和交期通过邮件发送。回复邮件即可追加规格。',
  next3: `开具形式发票后电汇（T/T）。${FACTS.incoterm} 韩国工厂交货，运费可按需报价。`,
  view: '查看清单 →', addPage: '+ 加入询价清单', matOpt: '材质（选填）', qtyOpt: '数量（选填）',
  addedPage: n => `已添加 · 清单共 ${n} 项`, review: '确认并提交 →',
  bar: n => `询价清单 · ${n}`, open: '打开', hide: '收起',
  intro: n => `清单中已有 ${n} 项。可继续粘贴规格或提问，然后提交。`,
  escHint: '工程师会确认此项，会随询价一起提交。',
};

const zhTw: InqDict = {
  title: '詢價清單',
  empty: '在對話中貼上型號、尺寸或清單，或在任一規格頁加入。都會彙整在這裡。',
  hint: '勾選需要報價的項目。材質或數量可留空——我們會以電子郵件確認。',
  st: { quote: '報價', question: '僅詢問', check: '工程師確認' },
  notSet: '待定', part: '型號', dims: '內徑 × 線徑 mm', mat: '材質', qty: '數量',
  include: '加入報價', addToQuote: '+ 加入報價', inQuote: '已加入報價', remove: '刪除', clear: '清空清單',
  added: '已加入', updated: '已修改', removed: '已刪除',
  tabChat: '對話', tabInq: '清單',
  summary: (q, c, x) => join([q > 0 && `報價 ${q}`, c > 0 && `待確認 ${c}`, x > 0 && `僅詢問 ${x}`]),
  sendTitle: n => (n ? `送出 ${n} 項詢價` : '把問題送給工程師'),
  next: '接下來',
  next1: '工程師核對規格與材質，資料不足時會與您確認。',
  next2: '價格與交期以電子郵件回覆。回信即可追加規格。',
  next3: `開立發票後電匯（T/T）。${FACTS.incoterm} 韓國工廠交貨，運費可依需求報價。`,
  view: '查看清單 →', addPage: '+ 加入詢價清單', matOpt: '材質（選填）', qtyOpt: '數量（選填）',
  addedPage: n => `已加入 · 清單共 ${n} 項`, review: '確認並送出 →',
  bar: n => `詢價清單 · ${n}`, open: '開啟', hide: '收合',
  intro: n => `清單中已有 ${n} 項。可繼續貼上規格或提問，再送出。`,
  escHint: '工程師會確認此項，會隨詢價一起送出。',
};

const ko: InqDict = {
  title: '문의서',
  empty: '대화창에 형번·치수·목록을 붙여 넣거나, 규격 페이지에서 «문의에 추가»를 누르세요. 여기에 모입니다.',
  hint: '견적 받을 줄에 체크하세요. 재질·수량은 비워도 됩니다 — 담당자가 메일로 여쭙니다.',
  st: { quote: '견적', question: '질문만', check: '엔지니어 확인' },
  notSet: '미정', part: '규격', dims: '내경 × 두께 mm', mat: '재질', qty: '수량',
  include: '견적에 포함', addToQuote: '+ 견적에 넣기', inQuote: '견적 포함', remove: '빼기', clear: '목록 비우기',
  added: '담음', updated: '수정', removed: '뺌',
  tabChat: '대화', tabInq: '문의서',
  summary: (q, c, x) => join([q > 0 && `견적 ${q}`, c > 0 && `확인 ${c}`, x > 0 && `질문만 ${x}`]),
  sendTitle: n => (n ? `${n}개 품목 견적 문의 보내기` : '엔지니어에게 문의 보내기'),
  next: '이후 진행',
  next1: '엔지니어가 규격·재질을 확인하고, 빠진 내용은 여쭙니다.',
  next2: '가격·납기를 메일로 회신드립니다. 규격 추가는 그 메일에 답장하시면 됩니다.',
  next3: `세금계산서(수출은 인보이스) 발행 후 계좌이체. ${FACTS.incoterm}(공장 인도), 운송은 요청 시 견적.`,
  view: '문의서 보기 →', addPage: '+ 문의에 추가', matOpt: '재질 (선택)', qtyOpt: '수량 (선택)',
  addedPage: n => `담았습니다 · 문의서 ${n}줄`, review: '확인하고 보내기 →',
  bar: n => `문의서 · ${n}`, open: '열기', hide: '접기',
  intro: n => `문의서에 ${n}줄이 있습니다. 규격을 더 붙여 넣거나 궁금한 점을 물어보신 뒤 보내세요.`,
  escHint: '엔지니어가 확인합니다. 문의서를 보낼 때 함께 전달됩니다.',
};

const vi: InqDict = {
  title: 'Yêu cầu của bạn',
  empty: 'Dán mã, kích thước hoặc danh sách vào khung chat, hoặc thêm từ bất kỳ trang kích thước nào. Tất cả được gom ở đây.',
  hint: 'Đánh dấu các dòng cần báo giá. Có thể để trống vật liệu hoặc số lượng — chúng tôi sẽ hỏi qua email.',
  st: { quote: 'Báo giá', question: 'Chỉ hỏi', check: 'Kỹ sư kiểm tra' },
  notSet: 'chưa có', part: 'Mã', dims: 'ID × CS mm', mat: 'Vật liệu', qty: 'SL',
  include: 'Đưa vào báo giá', addToQuote: '+ Báo giá', inQuote: 'Trong báo giá', remove: 'Bỏ', clear: 'Xóa danh sách',
  added: 'Đã thêm', updated: 'Đã sửa', removed: 'Đã bỏ',
  tabChat: 'Chat', tabInq: 'Yêu cầu',
  summary: (q, c, x) => join([q > 0 && `${q} báo giá`, c > 0 && `${c} cần kiểm tra`, x > 0 && `${x} chỉ hỏi`]),
  sendTitle: n => (n ? `Gửi ${n} dòng để báo giá` : 'Gửi câu hỏi cho kỹ sư'),
  next: 'Các bước tiếp theo',
  next1: 'Kỹ sư kiểm tra kích thước và vật liệu, hỏi lại nếu còn thiếu.',
  next2: 'Giá và thời gian giao hàng được gửi qua email. Trả lời email để thêm kích thước.',
  next3: `Hóa đơn, sau đó chuyển khoản (T/T). ${FACTS.incoterm} Hàn Quốc — cước vận chuyển báo theo yêu cầu.`,
  view: 'Xem yêu cầu →', addPage: '+ Thêm vào yêu cầu', matOpt: 'Vật liệu (tùy chọn)', qtyOpt: 'SL (tùy chọn)',
  addedPage: n => `Đã thêm · ${n} dòng trong yêu cầu`, review: 'Kiểm tra và gửi →',
  bar: n => `Yêu cầu của bạn · ${n}`, open: 'Mở', hide: 'Ẩn',
  intro: n => `Yêu cầu có ${n} dòng. Dán thêm kích thước hoặc đặt câu hỏi — rồi gửi.`,
  escHint: 'Kỹ sư sẽ kiểm tra mục này. Nó được gửi kèm yêu cầu của bạn.',
};

const id: InqDict = {
  title: 'Permintaan Anda',
  empty: 'Tempel nomor part, ukuran atau daftar di chat, atau tambahkan dari halaman ukuran mana pun. Semuanya terkumpul di sini.',
  hint: 'Centang baris yang ingin dibuatkan penawaran. Material atau jumlah boleh kosong — kami tanyakan lewat email.',
  st: { quote: 'Penawaran', question: 'Hanya tanya', check: 'Cek engineer' },
  notSet: 'belum ada', part: 'Part', dims: 'ID × CS mm', mat: 'Material', qty: 'Jml',
  include: 'Masukkan ke penawaran', addToQuote: '+ Minta penawaran', inQuote: 'Dalam penawaran', remove: 'Hapus', clear: 'Kosongkan daftar',
  added: 'Ditambahkan', updated: 'Diubah', removed: 'Dihapus',
  tabChat: 'Chat', tabInq: 'Permintaan',
  summary: (q, c, x) => join([q > 0 && `${q} penawaran`, c > 0 && `${c} dicek`, x > 0 && `${x} hanya tanya`]),
  sendTitle: n => (n ? `Kirim ${n} baris untuk penawaran` : 'Kirim pertanyaan ke engineer'),
  next: 'Langkah berikutnya',
  next1: 'Engineer memeriksa ukuran dan material, dan menanyakan yang kurang.',
  next2: 'Harga dan lead time dikirim lewat email. Balas email untuk menambah ukuran.',
  next3: `Invoice, lalu transfer bank (T/T). ${FACTS.incoterm} Korea — ongkos kirim dihitung sesuai permintaan.`,
  view: 'Lihat permintaan →', addPage: '+ Tambah ke permintaan', matOpt: 'Material (opsional)', qtyOpt: 'Jml (opsional)',
  addedPage: n => `Ditambahkan · ${n} baris di permintaan`, review: 'Periksa & kirim →',
  bar: n => `Permintaan Anda · ${n}`, open: 'Buka', hide: 'Sembunyikan',
  intro: n => `Permintaan berisi ${n} baris. Tempel ukuran lain atau ajukan pertanyaan — lalu kirim.`,
  escHint: 'Engineer akan memeriksanya. Ikut terkirim bersama permintaan Anda.',
};

const th: InqDict = {
  title: 'รายการสอบถาม',
  empty: 'วางรหัส ขนาด หรือรายการลงในแชท หรือเพิ่มจากหน้าขนาดใดก็ได้ ทุกอย่างจะรวมอยู่ที่นี่',
  hint: 'ติ๊กบรรทัดที่ต้องการใบเสนอราคา เว้นวัสดุหรือจำนวนไว้ได้ — เราจะสอบถามทางอีเมล',
  st: { quote: 'ขอราคา', question: 'สอบถามเท่านั้น', check: 'วิศวกรตรวจสอบ' },
  notSet: 'ยังไม่ระบุ', part: 'รหัส', dims: 'ID × CS mm', mat: 'วัสดุ', qty: 'จำนวน',
  include: 'รวมในใบเสนอราคา', addToQuote: '+ ขอราคา', inQuote: 'อยู่ในใบเสนอราคา', remove: 'ลบ', clear: 'ล้างรายการ',
  added: 'เพิ่มแล้ว', updated: 'แก้ไขแล้ว', removed: 'ลบแล้ว',
  tabChat: 'แชท', tabInq: 'รายการ',
  summary: (q, c, x) => join([q > 0 && `ขอราคา ${q}`, c > 0 && `ตรวจสอบ ${c}`, x > 0 && `สอบถาม ${x}`]),
  sendTitle: n => (n ? `ส่ง ${n} รายการเพื่อขอใบเสนอราคา` : 'ส่งคำถามถึงวิศวกร'),
  next: 'ขั้นตอนต่อไป',
  next1: 'วิศวกรตรวจสอบขนาดและวัสดุ และสอบถามหากข้อมูลไม่ครบ',
  next2: 'ราคาและระยะเวลาส่งของจะส่งทางอีเมล ตอบกลับอีเมลเพื่อเพิ่มขนาดได้',
  next3: `ออกใบแจ้งหนี้ แล้วโอนเงิน (T/T) ${FACTS.incoterm} เกาหลี — ค่าขนส่งเสนอราคาตามคำขอ`,
  view: 'ดูรายการ →', addPage: '+ เพิ่มในรายการสอบถาม', matOpt: 'วัสดุ (ไม่บังคับ)', qtyOpt: 'จำนวน (ไม่บังคับ)',
  addedPage: n => `เพิ่มแล้ว · รายการสอบถาม ${n} บรรทัด`, review: 'ตรวจสอบและส่ง →',
  bar: n => `รายการสอบถาม · ${n}`, open: 'เปิด', hide: 'ซ่อน',
  intro: n => `รายการสอบถามมี ${n} บรรทัด วางขนาดเพิ่มหรือถามได้เลย แล้วกดส่ง`,
  escHint: 'วิศวกรจะตรวจสอบเรื่องนี้ และจะส่งไปพร้อมรายการสอบถามของคุณ',
};

const hi: InqDict = {
  title: 'आपकी पूछताछ',
  empty: 'चैट में पार्ट नंबर, साइज़ या लिस्ट पेस्ट करें — या किसी भी साइज़ पेज से जोड़ें। सब यहाँ जमा होता है।',
  hint: 'जिन लाइनों का कोटेशन चाहिए उन्हें टिक करें। मटीरियल या मात्रा खाली छोड़ सकते हैं — हम ईमेल पर पूछ लेंगे।',
  st: { quote: 'कोटेशन', question: 'सिर्फ़ सवाल', check: 'इंजीनियर जाँच' },
  notSet: 'तय नहीं', part: 'पार्ट', dims: 'ID × CS mm', mat: 'मटीरियल', qty: 'मात्रा',
  include: 'कोटेशन में शामिल करें', addToQuote: '+ कोटेशन में जोड़ें', inQuote: 'कोटेशन में', remove: 'हटाएँ', clear: 'लिस्ट खाली करें',
  added: 'जोड़ा', updated: 'बदला', removed: 'हटाया',
  tabChat: 'चैट', tabInq: 'पूछताछ',
  summary: (q, c, x) => join([q > 0 && `कोटेशन ${q}`, c > 0 && `जाँच ${c}`, x > 0 && `सिर्फ़ सवाल ${x}`]),
  sendTitle: n => (n ? `${n} लाइनें कोटेशन के लिए भेजें` : 'इंजीनियर को सवाल भेजें'),
  next: 'आगे क्या होगा',
  next1: 'इंजीनियर साइज़ और मटीरियल जाँचता है और कुछ कम हो तो पूछता है।',
  next2: 'कीमत और डिलीवरी समय ईमेल पर मिलेगा। और साइज़ जोड़ने के लिए उसी ईमेल का जवाब दें।',
  next3: `इनवॉइस, फिर बैंक ट्रांसफ़र (T/T)। ${FACTS.incoterm} कोरिया — फ़्रेट अनुरोध पर कोट किया जाता है।`,
  view: 'पूछताछ देखें →', addPage: '+ पूछताछ में जोड़ें', matOpt: 'मटीरियल (वैकल्पिक)', qtyOpt: 'मात्रा (वैकल्पिक)',
  addedPage: n => `जोड़ा गया · पूछताछ में ${n} लाइनें`, review: 'जाँचें और भेजें →',
  bar: n => `आपकी पूछताछ · ${n}`, open: 'खोलें', hide: 'छिपाएँ',
  intro: n => `आपकी पूछताछ में ${n} लाइनें हैं। और साइज़ पेस्ट करें या सवाल पूछें — फिर भेजें।`,
  escHint: 'इंजीनियर इसे जाँचेगा। यह आपकी पूछताछ के साथ भेजा जाएगा।',
};

const ar: InqDict = {
  title: 'طلبك',
  empty: 'الصق أرقام القطع أو المقاسات أو قائمة في المحادثة، أو أضف مقاسات من أي صفحة مقاسات. تُجمع كلها هنا.',
  hint: 'حدّد السطور التي تريد تسعيرها. يمكن ترك المادة أو الكمية فارغة — سنسألك عبر البريد.',
  st: { quote: 'للتسعير', question: 'استفسار فقط', check: 'مراجعة المهندس' },
  notSet: 'غير محدد', part: 'القطعة', dims: 'ID × CS مم', mat: 'المادة', qty: 'الكمية',
  include: 'إدراج في عرض السعر', addToQuote: '+ أضف للتسعير', inQuote: 'ضمن العرض', remove: 'حذف', clear: 'إفراغ القائمة',
  added: 'أُضيف', updated: 'عُدّل', removed: 'حُذف',
  tabChat: 'المحادثة', tabInq: 'الطلب',
  summary: (q, c, x) => join([q > 0 && `للتسعير ${q}`, c > 0 && `للمراجعة ${c}`, x > 0 && `استفسار ${x}`]),
  sendTitle: n => (n ? `إرسال ${n} سطر للتسعير` : 'أرسل سؤالك إلى مهندس'),
  next: 'الخطوات التالية',
  next1: 'يراجع المهندس المقاس والمادة ويسألك عن أي نقص.',
  next2: 'يصلك السعر ومدة التوريد بالبريد. للرد وإضافة مقاسات أخرى استخدم نفس الرسالة.',
  next3: `فاتورة ثم تحويل بنكي (T/T). ${FACTS.incoterm} كوريا — الشحن يُسعَّر عند الطلب.`,
  view: 'عرض الطلب ←', addPage: '+ أضف إلى الطلب', matOpt: 'المادة (اختياري)', qtyOpt: 'الكمية (اختياري)',
  addedPage: n => `أُضيف · ${n} سطر في طلبك`, review: 'راجع وأرسل ←',
  bar: n => `طلبك · ${n}`, open: 'فتح', hide: 'إخفاء',
  intro: n => `في طلبك ${n} سطر. الصق مقاسات أخرى أو اسأل ما تريد — ثم أرسل.`,
  escHint: 'سيراجع المهندس هذا، وسيُرسل مع طلبك.',
};

export const INQ_T: Record<Lang, InqDict> = { en, zh, 'zh-tw': zhTw, ja, de, es, fr, pt, ru, ar, hi, id, vi, th, tr, it, pl, ko };
