// 홈 화면 자주 묻는 질문 — 18개 언어. FAQPage 구조화 데이터로도 나간다 (검색·AI 검색이 그대로 인용하기 좋게).
// 회사 사실(MOQ·재질 수·인도 조건·교환 기한)은 lib/facts.ts에서 받는다. 가격·납기·재고 숫자와 금형 정보는 쓰지 않는다.

import type { Lang } from '@/lib/i18n';

export interface FaqFacts {
  moq: number;
  n: number;
  mats: string;
  inc: string;
  days: number;
}
export interface FaqDict {
  title: string;
  sub: string;
  items: (f: FaqFacts) => [string, string][];
}

const STDS = 'AS568, JIS B 2401 (= KS B 2805), ISO 3601-1 (= DIN 3771), S series';
const XREF = 'BS 1806, MS28775, NAS1612';

const en: FaqDict = {
  title: 'Frequently asked questions',
  sub: 'Ordering, standards, payment and delivery.',
  items: f => [
    ['How do I get a quote?', 'Type a part number, size, drawing or question in the box above. The AI quoting engineer confirms the standard size, compound and quantity; then press “Request quote” and an engineer replies by email with price and lead time.'],
    ['What is the minimum order?', `${f.moq} piece. Bulk orders are welcome too.`],
    ['Which compounds do you make?', `Every compound is made in-house in Korea — including ${f.mats}.`],
    ['Which standards do you cover?', `${STDS} and common metric sizes. Cross-references such as ${XREF} are matched to these sizes.`],
    ['Do you make non-standard sizes?', 'Yes. Send the measured size or a drawing with compound and quantity; an engineer reviews it and replies with a quote.'],
    ['How do payment and delivery work?', `Export orders are invoiced and paid by bank transfer (T/T). Our standard term is ${f.inc} Busan, Korea, but we can also quote FOB, CIF, DAP or other Incoterms — tell us the term and destination you want and we include freight in the quotation. We supply worldwide.`],
    ['What if a part is defective?', `Defective or mis-shipped parts are replaced free of charge if reported within ${f.days} days of receipt. Custom non-standard sizes and special compounds cannot be returned.`],
  ],
};

const de: FaqDict = {
  title: 'Häufige Fragen',
  sub: 'Bestellung, Normen, Zahlung und Lieferung.',
  items: f => [
    ['Wie erhalte ich ein Angebot?', 'Teilenummer, Abmessung, Zeichnung oder Frage oben eingeben. Der KI-Angebotsingenieur bestätigt Normgröße, Werkstoff und Menge; dann auf „Angebot anfordern“ klicken — ein Ingenieur nennt Preis und Lieferzeit per E-Mail.'],
    ['Wie hoch ist die Mindestmenge?', `${f.moq} Stück. Großmengen sind ebenfalls willkommen.`],
    ['Welche Werkstoffe fertigen Sie?', `Alle Werkstoffe in eigener Fertigung in Korea — darunter ${f.mats}.`],
    ['Welche Normen decken Sie ab?', `${STDS} und gängige metrische Größen. Vergleichsangaben wie ${XREF} werden diesen Größen zugeordnet.`],
    ['Fertigen Sie Sondergrößen?', 'Ja. Gemessenes Maß oder Zeichnung mit Werkstoff und Menge senden; ein Ingenieur prüft und schickt ein Angebot.'],
    ['Wie laufen Zahlung und Lieferung?', `Exportaufträge werden per Rechnung und Banküberweisung (T/T) bezahlt. Standard ist ${f.inc} Busan, Korea; auf Wunsch bieten wir auch FOB, CIF, DAP oder andere Incoterms an — nennen Sie uns Lieferbedingung und Bestimmungsort, dann ist die Fracht im Angebot enthalten. Wir liefern weltweit.`],
    ['Was, wenn ein Teil fehlerhaft ist?', `Fehlerhafte oder falsch gelieferte Teile ersetzen wir kostenlos, wenn sie innerhalb von ${f.days} Tagen nach Erhalt gemeldet werden. Sondergrößen und Spezialwerkstoffe sind vom Umtausch ausgeschlossen.`],
  ],
};

const es: FaqDict = {
  title: 'Preguntas frecuentes',
  sub: 'Pedidos, normas, pago y entrega.',
  items: f => [
    ['¿Cómo obtengo una cotización?', 'Escriba arriba la referencia, medida, plano o pregunta. El ingeniero de cotización con IA confirma la medida estándar, el compuesto y la cantidad; pulse «Cotizar» y un ingeniero le responde por correo con precio y plazo.'],
    ['¿Cuál es el pedido mínimo?', `${f.moq} pieza. También atendemos grandes volúmenes.`],
    ['¿Qué compuestos fabrican?', `Todos los compuestos son de fabricación propia en Corea, entre ellos ${f.mats}.`],
    ['¿Qué normas cubren?', `${STDS} y medidas métricas habituales. Equivalencias como ${XREF} se asignan a estas medidas.`],
    ['¿Fabrican medidas especiales?', 'Sí. Envíe la medida tomada o un plano con compuesto y cantidad; un ingeniero lo revisa y le envía una cotización.'],
    ['¿Cómo funcionan el pago y la entrega?', `Los pedidos de exportación se facturan y pagan por transferencia bancaria (T/T). La condición estándar es ${f.inc} Busan, Corea, pero también cotizamos FOB, CIF, DAP u otros Incoterms: indíquenos la condición y el destino que desea e incluimos el flete en la cotización. Suministramos a todo el mundo.`],
    ['¿Y si una pieza llega defectuosa?', `Reponemos sin coste las piezas defectuosas o mal enviadas si se notifican dentro de ${f.days} días desde la recepción. Las medidas especiales y los compuestos especiales no admiten devolución.`],
  ],
};

const fr: FaqDict = {
  title: 'Questions fréquentes',
  sub: 'Commande, normes, paiement et livraison.',
  items: f => [
    ['Comment obtenir un devis ?', 'Saisissez ci-dessus une référence, une cote, un plan ou une question. L’ingénieur devis IA confirme la dimension normalisée, la matière et la quantité ; cliquez sur « Demander un devis » et un ingénieur vous répond par e-mail avec prix et délai.'],
    ['Quelle est la quantité minimale ?', `${f.moq} pièce. Les grandes séries sont aussi les bienvenues.`],
    ['Quelles matières fabriquez-vous ?', `Toutes nos matières sont fabriquées en interne en Corée, dont ${f.mats}.`],
    ['Quelles normes couvrez-vous ?', `${STDS} et dimensions métriques courantes. Les correspondances comme ${XREF} sont rapprochées de ces dimensions.`],
    ['Fabriquez-vous des dimensions spéciales ?', 'Oui. Envoyez la cote mesurée ou un plan avec matière et quantité ; un ingénieur l’étudie et vous envoie un devis.'],
    ['Comment se passent paiement et livraison ?', `Les commandes export sont facturées et payées par virement bancaire (T/T). La condition standard est ${f.inc} Busan, Corée, mais nous pouvons aussi coter en FOB, CIF, DAP ou autre Incoterm : indiquez-nous la condition et la destination souhaitées et le transport sera inclus dans le devis. Nous livrons dans le monde entier.`],
    ['Et si une pièce est défectueuse ?', `Les pièces défectueuses ou erronées sont remplacées gratuitement si elles sont signalées sous ${f.days} jours après réception. Les dimensions spéciales et matières spéciales ne sont pas reprises.`],
  ],
};

const pt: FaqDict = {
  title: 'Perguntas frequentes',
  sub: 'Pedidos, normas, pagamento e entrega.',
  items: f => [
    ['Como recebo uma cotação?', 'Digite acima o código, medida, desenho ou pergunta. O engenheiro de cotação com IA confirma a medida padrão, o composto e a quantidade; clique em “Solicitar cotação” e um engenheiro responde por e-mail com preço e prazo.'],
    ['Qual é o pedido mínimo?', `${f.moq} peça. Grandes volumes também são bem-vindos.`],
    ['Quais compostos vocês fabricam?', `Todos os compostos são de fabricação própria na Coreia, incluindo ${f.mats}.`],
    ['Quais normas vocês atendem?', `${STDS} e medidas métricas usuais. Equivalências como ${XREF} são relacionadas a essas medidas.`],
    ['Fabricam medidas especiais?', 'Sim. Envie a medida ou um desenho com composto e quantidade; um engenheiro analisa e envia a cotação.'],
    ['Como funcionam pagamento e entrega?', `Pedidos de exportação são faturados e pagos por transferência bancária (T/T). A condição padrão é ${f.inc} Busan, Coreia, mas também cotamos FOB, CIF, DAP ou outros Incoterms — informe a condição e o destino desejados e incluímos o frete na cotação. Fornecemos para todo o mundo.`],
    ['E se uma peça vier com defeito?', `Peças com defeito ou enviadas errado são substituídas sem custo se informadas em até ${f.days} dias do recebimento. Medidas especiais e compostos especiais não aceitam devolução.`],
  ],
};

const it: FaqDict = {
  title: 'Domande frequenti',
  sub: 'Ordini, norme, pagamento e consegna.',
  items: f => [
    ['Come ottengo un preventivo?', 'Scrivete sopra codice, misura, disegno o domanda. L’ingegnere preventivi IA conferma misura standard, mescola e quantità; premete “Richiedi preventivo” e un ingegnere risponde via e-mail con prezzo e tempi di consegna.'],
    ['Qual è l’ordine minimo?', `${f.moq} pezzo. Sono benvenute anche grandi quantità.`],
    ['Quali mescole producete?', `Tutte le mescole sono di produzione propria in Corea, tra cui ${f.mats}.`],
    ['Quali norme coprite?', `${STDS} e misure metriche comuni. Corrispondenze come ${XREF} vengono ricondotte a queste misure.`],
    ['Producete misure speciali?', 'Sì. Inviate la misura rilevata o un disegno con mescola e quantità; un ingegnere li valuta e invia un preventivo.'],
    ['Come funzionano pagamento e consegna?', `Gli ordini export sono fatturati e pagati con bonifico bancario (T/T). La resa standard è ${f.inc} Busan, Corea, ma possiamo quotare anche FOB, CIF, DAP o altri Incoterms: indicateci resa e destinazione desiderate e includiamo il trasporto nell'offerta. Forniamo in tutto il mondo.`],
    ['E se un pezzo è difettoso?', `I pezzi difettosi o spediti per errore vengono sostituiti gratuitamente se segnalati entro ${f.days} giorni dal ricevimento. Misure speciali e mescole speciali non sono restituibili.`],
  ],
};

const pl: FaqDict = {
  title: 'Najczęstsze pytania',
  sub: 'Zamówienia, normy, płatność i dostawa.',
  items: f => [
    ['Jak otrzymać wycenę?', 'Wpisz powyżej numer części, wymiar, rysunek lub pytanie. Inżynier wycen AI potwierdzi rozmiar normowy, mieszankę i ilość; kliknij „Zapytaj o wycenę”, a inżynier odpowie e-mailem z ceną i terminem.'],
    ['Jaka jest minimalna ilość?', `${f.moq} szt. Duże ilości również realizujemy.`],
    ['Jakie mieszanki produkujecie?', `Wszystkie mieszanki z własnej produkcji w Korei, m.in. ${f.mats}.`],
    ['Jakie normy obsługujecie?', `${STDS} oraz popularne rozmiary metryczne. Odpowiedniki takie jak ${XREF} przypisujemy do tych rozmiarów.`],
    ['Czy wykonujecie rozmiary nietypowe?', 'Tak. Prześlij zmierzony wymiar lub rysunek z mieszanką i ilością; inżynier sprawdzi i przyśle wycenę.'],
    ['Jak wygląda płatność i dostawa?', `Zamówienia eksportowe — faktura i przelew bankowy (T/T). Standardowo ${f.inc} Pusan, Korea, ale możemy też wycenić FOB, CIF, DAP lub inne Incoterms — podaj warunek i miejsce dostawy, a transport uwzględnimy w ofercie. Dostarczamy na cały świat.`],
    ['Co jeśli część jest wadliwa?', `Wadliwe lub błędnie wysłane części wymieniamy bezpłatnie, jeśli zgłoszenie nastąpi w ciągu ${f.days} dni od odbioru. Rozmiary nietypowe i mieszanki specjalne nie podlegają zwrotowi.`],
  ],
};

const tr: FaqDict = {
  title: 'Sık sorulan sorular',
  sub: 'Sipariş, standartlar, ödeme ve teslimat.',
  items: f => [
    ['Nasıl teklif alırım?', 'Yukarıdaki kutuya parça numarası, ölçü, teknik resim veya soru yazın. Yapay zekâ teklif mühendisi standart ölçüyü, malzemeyi ve miktarı doğrular; “Teklif iste”ye basın, bir mühendis fiyat ve termini e-postayla bildirir.'],
    ['Minimum sipariş nedir?', `${f.moq} adet. Toplu siparişler de memnuniyetle karşılanır.`],
    ['Hangi malzemeleri üretiyorsunuz?', `Tüm malzemeler Kore’de kendi üretimimizdir; aralarında ${f.mats} var.`],
    ['Hangi standartları kapsıyorsunuz?', `${STDS} ve yaygın metrik ölçüler. ${XREF} gibi muadiller bu ölçülerle eşleştirilir.`],
    ['Özel ölçü üretiyor musunuz?', 'Evet. Ölçtüğünüz değeri veya teknik resmi malzeme ve miktarla gönderin; bir mühendis inceleyip teklif gönderir.'],
    ['Ödeme ve teslimat nasıl?', `İhracat siparişleri fatura ile banka havalesiyle (T/T) ödenir. Standart teslim şekli ${f.inc} Busan, Kore'dir; istenirse FOB, CIF, DAP veya diğer Incoterms ile de fiyat veririz — istediğiniz teslim şeklini ve varış yerini bildirin, navlunu teklife dahil edelim. Dünyanın her yerine tedarik ediyoruz.`],
    ['Parça kusurluysa ne olur?', `Kusurlu veya yanlış gönderilen parçalar, teslimden itibaren ${f.days} gün içinde bildirilirse ücretsiz değiştirilir. Özel ölçüler ve özel malzemeler iade edilemez.`],
  ],
};

const ru: FaqDict = {
  title: 'Частые вопросы',
  sub: 'Заказ, стандарты, оплата и доставка.',
  items: f => [
    ['Как получить коммерческое предложение?', 'Введите выше номер, размер, чертёж или вопрос. ИИ-инженер подтвердит стандартный размер, материал и количество; нажмите «Запросить КП» — инженер пришлёт цену и срок по e-mail.'],
    ['Какой минимальный заказ?', `${f.moq} шт. Крупные партии тоже принимаем.`],
    ['Какие материалы вы производите?', `Все материалы — собственного производства в Корее, в том числе ${f.mats}.`],
    ['Какие стандарты вы охватываете?', `${STDS} и распространённые метрические размеры. Аналоги вроде ${XREF} сопоставляются с этими размерами.`],
    ['Делаете ли нестандартные размеры?', 'Да. Пришлите замеренный размер или чертёж с материалом и количеством — инженер рассмотрит и пришлёт КП.'],
    ['Как устроены оплата и доставка?', `Экспортные заказы оплачиваются по счёту банковским переводом (T/T). Базовое условие — ${f.inc} Пусан, Корея, но по запросу считаем и FOB, CIF, DAP или другие Incoterms: укажите нужное условие и место назначения — доставку включим в предложение. Поставляем по всему миру.`],
    ['Что если деталь бракованная?', `Бракованные или ошибочно отправленные детали заменяем бесплатно, если о них сообщили в течение ${f.days} дней после получения. Нестандартные размеры и специальные материалы возврату не подлежат.`],
  ],
};

const ja: FaqDict = {
  title: 'よくあるご質問',
  sub: 'ご注文・規格・お支払い・お引き渡し。',
  items: f => [
    ['見積はどうやって依頼しますか？', '上の入力欄に品番・寸法・図面・ご質問を入力してください。AI見積エンジニアが規格サイズ・材質・数量を確認し、「見積を依頼」を押すと担当エンジニアが価格と納期をメールでご回答します。'],
    ['最小注文数は？', `${f.moq}個からです。大量のご注文も承ります。`],
    ['どの材質に対応していますか？', `すべての材質を韓国の自社工場で生産しています（${f.mats} など）。`],
    ['どの規格に対応していますか？', `${STDS} と一般的なメートルサイズです。${XREF} などの相当品もこれらのサイズに照合します。`],
    ['規格外サイズも製作できますか？', 'はい。実測寸法または図面を材質・数量とともにお送りください。担当エンジニアが確認してお見積りします。'],
    ['支払いと引き渡しは？', `輸出のご注文は請求書による銀行振込（T/T）です。基本は${f.inc} 釜山（韓国）ですが、ご希望によりFOB・CIF・DAPなど他の条件でもお見積りします。ご希望の条件と仕向地をお知らせいただければ、運賃を含めてご案内します。世界中に供給しています。`],
    ['不良品が届いた場合は？', `受領後${f.days}日以内にご連絡いただいた不良品・誤送品は無償で交換します。規格外サイズ・特殊材質の特注品は返品できません。`],
  ],
};

const zh: FaqDict = {
  title: '常见问题',
  sub: '订购、标准、付款与交货。',
  items: f => [
    ['如何获取报价？', '在上方输入框填写型号、尺寸、图纸或问题。AI报价工程师确认标准规格、材质和数量后，点击“询价”，工程师会通过邮件回复价格和交期。'],
    ['最小订量是多少？', `${f.moq} 件起订，也欢迎大批量订单。`],
    ['可以生产哪些材质？', `所有材质均在韩国自有工厂生产，包括 ${f.mats}。`],
    ['覆盖哪些标准？', `${STDS} 及常用公制规格。${XREF} 等对应型号也会匹配到这些规格。`],
    ['可以做非标尺寸吗？', '可以。请发送实测尺寸或图纸，并注明材质和数量，工程师审核后报价。'],
    ['付款和交货方式？', `出口订单凭发票银行电汇（T/T）付款。默认为 ${f.inc} 韩国釜山，也可按需报 FOB、CIF、DAP 等其他贸易条款——请告诉我们所需条款和目的地，运费将一并计入报价。我们供货至全球。`],
    ['收到不良品怎么办？', `收货后 ${f.days} 天内反馈的不良品或错发品免费更换。非标尺寸和特殊材质的定制品不予退货。`],
  ],
};

const zhTw: FaqDict = {
  title: '常見問題',
  sub: '訂購、標準、付款與交貨。',
  items: f => [
    ['如何取得報價？', '在上方輸入框填寫型號、尺寸、圖面或問題。AI報價工程師確認標準規格、材質與數量後，點選「詢價」，工程師會以電子郵件回覆價格與交期。'],
    ['最小訂量是多少？', `${f.moq} 件起訂，也歡迎大量訂單。`],
    ['可以生產哪些材質？', `所有材質皆於韓國自有工廠生產，包括 ${f.mats}。`],
    ['涵蓋哪些標準？', `${STDS} 及常用公制規格。${XREF} 等對應型號也會比對到這些規格。`],
    ['可以做非標準尺寸嗎？', '可以。請傳送實測尺寸或圖面，並註明材質與數量，工程師審核後報價。'],
    ['付款與交貨方式？', `出口訂單憑發票銀行電匯（T/T）付款。預設為 ${f.inc} 韓國釜山，也可依需求報 FOB、CIF、DAP 等其他貿易條件——請告訴我們所需條件與目的地，運費將一併計入報價。我們供貨至全球。`],
    ['收到不良品怎麼辦？', `收貨後 ${f.days} 天內反映的不良品或錯寄品免費更換。非標準尺寸與特殊材質的訂製品不接受退貨。`],
  ],
};

const ko: FaqDict = {
  title: '자주 묻는 질문',
  sub: '주문·규격·결제·배송.',
  items: f => [
    ['견적은 어떻게 받나요?', '위 입력창에 형번·치수·도면·질문을 입력하세요. AI 견적 엔지니어가 표준 규격·재질·수량을 확인하고, 「견적 요청」을 누르면 담당자가 가격과 납기를 메일로 회신합니다.'],
    ['최소 주문 수량은요?', `${f.moq}개부터입니다. 대량 주문도 환영합니다.`],
    ['어떤 재질을 만드나요?', `모든 재질을 한국 자체 공장에서 생산합니다. ${f.mats} 등.`],
    ['어떤 규격을 다루나요?', `${STDS}와 많이 쓰는 미터 규격입니다. ${XREF} 같은 대응 형번도 이 규격으로 맞춰 드립니다.`],
    ['비표준 치수도 만드나요?', '네. 실측 치수(내경·두께)나 도면을 재질·수량과 함께 보내 주시면 담당자가 검토해 견적을 드립니다.'],
    ['결제와 배송은요?', `국내는 세금계산서·계좌이체, 수출은 인보이스·해외 송금(T/T)입니다. 인도 조건은 기본 ${f.inc} 부산이지만, 원하시면 FOB·CIF·DAP 등 다른 조건으로도 견적드립니다. 원하시는 조건과 도착지를 알려 주시면 운임까지 포함해 안내드려요. 전 세계로 공급합니다.`],
    ['불량품이 오면요?', `받으신 날부터 ${f.days}일 안에 알려 주신 불량·오배송 제품은 무상 교환합니다. 주문 제작한 비표준 치수·특수 재질은 반품되지 않습니다.`],
  ],
};

const vi: FaqDict = {
  title: 'Câu hỏi thường gặp',
  sub: 'Đặt hàng, tiêu chuẩn, thanh toán và giao hàng.',
  items: f => [
    ['Làm sao để nhận báo giá?', 'Nhập mã, kích thước, bản vẽ hoặc câu hỏi vào ô phía trên. Kỹ sư báo giá AI xác nhận kích thước tiêu chuẩn, vật liệu và số lượng; bấm “Yêu cầu báo giá” và kỹ sư sẽ gửi giá, thời gian giao qua email.'],
    ['Đơn hàng tối thiểu là bao nhiêu?', `${f.moq} cái. Đơn số lượng lớn cũng được hoan nghênh.`],
    ['Các bạn sản xuất vật liệu nào?', `Tất cả vật liệu đều tự sản xuất tại Hàn Quốc, gồm ${f.mats}.`],
    ['Các bạn có những tiêu chuẩn nào?', `${STDS} và các kích thước hệ mét thông dụng. Mã tương đương như ${XREF} được quy đổi sang các kích thước này.`],
    ['Có làm kích thước phi tiêu chuẩn không?', 'Có. Gửi kích thước đo được hoặc bản vẽ kèm vật liệu và số lượng; kỹ sư sẽ xem xét và gửi báo giá.'],
    ['Thanh toán và giao hàng thế nào?', `Đơn xuất khẩu thanh toán theo hóa đơn bằng chuyển khoản ngân hàng (T/T). Điều kiện mặc định là ${f.inc} Busan, Hàn Quốc, nhưng chúng tôi cũng báo giá FOB, CIF, DAP hoặc Incoterms khác — hãy cho biết điều kiện và nơi đến bạn muốn, chúng tôi sẽ tính cước vào báo giá. Chúng tôi cung cấp toàn cầu.`],
    ['Nếu hàng bị lỗi thì sao?', `Hàng lỗi hoặc giao nhầm được đổi miễn phí nếu báo trong vòng ${f.days} ngày kể từ khi nhận. Kích thước phi tiêu chuẩn và vật liệu đặc biệt không được trả lại.`],
  ],
};

const id: FaqDict = {
  title: 'Pertanyaan umum',
  sub: 'Pemesanan, standar, pembayaran, dan pengiriman.',
  items: f => [
    ['Bagaimana cara mendapat penawaran?', 'Ketik nomor part, ukuran, gambar teknik, atau pertanyaan di kotak atas. Insinyur penawaran AI memastikan ukuran standar, compound, dan jumlah; tekan “Minta penawaran” dan insinyur membalas lewat email dengan harga dan lead time.'],
    ['Berapa pesanan minimum?', `${f.moq} pcs. Pesanan besar juga dilayani.`],
    ['Compound apa saja yang diproduksi?', `Semua compound diproduksi sendiri di Korea, termasuk ${f.mats}.`],
    ['Standar apa saja yang dicakup?', `${STDS} serta ukuran metrik umum. Padanan seperti ${XREF} dicocokkan ke ukuran ini.`],
    ['Apakah membuat ukuran non-standar?', 'Ya. Kirim ukuran hasil ukur atau gambar teknik beserta compound dan jumlah; insinyur meninjau dan mengirim penawaran.'],
    ['Bagaimana pembayaran dan pengiriman?', `Pesanan ekspor dibayar dengan invoice melalui transfer bank (T/T). Syarat standar ${f.inc} Busan, Korea, tetapi kami juga bisa memberi penawaran FOB, CIF, DAP, atau Incoterms lain — sebutkan syarat dan tujuan yang Anda inginkan, ongkos kirim kami masukkan ke penawaran. Kami memasok ke seluruh dunia.`],
    ['Bagaimana jika barang cacat?', `Barang cacat atau salah kirim diganti gratis jika dilaporkan dalam ${f.days} hari sejak diterima. Ukuran non-standar dan compound khusus tidak dapat dikembalikan.`],
  ],
};

const th: FaqDict = {
  title: 'คำถามที่พบบ่อย',
  sub: 'การสั่งซื้อ มาตรฐาน การชำระเงิน และการส่งมอบ',
  items: f => [
    ['ขอใบเสนอราคาอย่างไร?', 'พิมพ์รหัส ขนาด แบบ หรือคำถามในช่องด้านบน วิศวกรเสนอราคา AI จะยืนยันขนาดมาตรฐาน วัสดุ และจำนวน จากนั้นกด “ขอใบเสนอราคา” วิศวกรจะแจ้งราคาและระยะเวลาส่งมอบทางอีเมล'],
    ['สั่งขั้นต่ำเท่าไร?', `${f.moq} ชิ้น และรับคำสั่งซื้อจำนวนมากด้วย`],
    ['ผลิตวัสดุอะไรบ้าง?', `ทุกวัสดุผลิตเองในเกาหลี ได้แก่ ${f.mats}`],
    ['รองรับมาตรฐานอะไรบ้าง?', `${STDS} และขนาดเมตริกทั่วไป รหัสเทียบเท่าเช่น ${XREF} จะจับคู่กับขนาดเหล่านี้`],
    ['ผลิตขนาดพิเศษได้ไหม?', 'ได้ ส่งขนาดที่วัดได้หรือแบบพร้อมวัสดุและจำนวน วิศวกรจะตรวจสอบและส่งใบเสนอราคา'],
    ['การชำระเงินและการส่งมอบเป็นอย่างไร?', `คำสั่งซื้อส่งออกชำระตามใบแจ้งหนี้ด้วยการโอนเงินผ่านธนาคาร (T/T) เงื่อนไขมาตรฐานคือ ${f.inc} ปูซาน เกาหลี แต่เราเสนอราคาแบบ FOB, CIF, DAP หรือ Incoterms อื่นได้ด้วย — แจ้งเงื่อนไขและปลายทางที่ต้องการ แล้วเราจะรวมค่าขนส่งไว้ในใบเสนอราคา เราจัดส่งทั่วโลก`],
    ['ถ้าสินค้าชำรุดล่ะ?', `สินค้าชำรุดหรือส่งผิดเปลี่ยนให้ฟรีหากแจ้งภายใน ${f.days} วันหลังได้รับ ขนาดพิเศษและวัสดุพิเศษที่สั่งผลิตไม่รับคืน`],
  ],
};

const hi: FaqDict = {
  title: 'अक्सर पूछे जाने वाले सवाल',
  sub: 'ऑर्डर, स्टैंडर्ड, भुगतान और डिलीवरी।',
  items: f => [
    ['कोटेशन कैसे मिलेगा?', 'ऊपर बॉक्स में पार्ट नंबर, साइज़, ड्रॉइंग या सवाल लिखें। AI कोटेशन इंजीनियर स्टैंडर्ड साइज़, कंपाउंड और मात्रा कन्फ़र्म करता है; “कोटेशन माँगें” दबाएँ, इंजीनियर ईमेल से प्राइस और लीड टाइम बताएँगे।'],
    ['न्यूनतम ऑर्डर कितना है?', `${f.moq} पीस। बड़े ऑर्डर भी लेते हैं।`],
    ['कौन-से कंपाउंड बनाते हैं?', `सभी कंपाउंड कोरिया में इन-हाउस बनते हैं, जैसे ${f.mats}।`],
    ['कौन-से स्टैंडर्ड कवर करते हैं?', `${STDS} और आम मेट्रिक साइज़। ${XREF} जैसे समकक्ष इन साइज़ से मिलाए जाते हैं।`],
    ['क्या नॉन-स्टैंडर्ड साइज़ बनाते हैं?', 'हाँ। मापा हुआ साइज़ या ड्रॉइंग, कंपाउंड और मात्रा के साथ भेजें; इंजीनियर देखकर कोटेशन भेजेंगे।'],
    ['भुगतान और डिलीवरी कैसे होती है?', `एक्सपोर्ट ऑर्डर इनवॉइस पर बैंक ट्रांसफ़र (T/T) से। मानक शर्त ${f.inc} बुसान, कोरिया है, लेकिन हम FOB, CIF, DAP या अन्य Incoterms पर भी कोटेशन दे सकते हैं — अपनी चाही गई शर्त और गंतव्य बताएँ, हम माल-भाड़ा कोटेशन में जोड़ देंगे। हम पूरी दुनिया में सप्लाई करते हैं।`],
    ['पार्ट ख़राब निकले तो?', `ख़राब या ग़लत भेजे गए पार्ट, मिलने के ${f.days} दिन के भीतर बताने पर मुफ़्त बदले जाते हैं। नॉन-स्टैंडर्ड साइज़ और स्पेशल कंपाउंड लौटाए नहीं जा सकते।`],
  ],
};

const ar: FaqDict = {
  title: 'الأسئلة الشائعة',
  sub: 'الطلب والمعايير والدفع والتسليم.',
  items: f => [
    ['كيف أحصل على عرض سعر؟', 'اكتب رقم القطعة أو المقاس أو الرسم أو سؤالك في المربع أعلاه. يؤكد مهندس التسعير بالذكاء الاصطناعي المقاس القياسي والخامة والكمية؛ اضغط «اطلب عرض سعر» وسيرد المهندس بالسعر ومدة التوريد عبر البريد الإلكتروني.'],
    ['ما الحد الأدنى للطلب؟', `${f.moq} قطعة، ونرحب بالطلبات الكبيرة أيضًا.`],
    ['ما الخامات التي تصنعونها؟', `جميع الخامات تُصنع داخليًا في كوريا، ومنها ${f.mats}.`],
    ['ما المعايير التي تغطونها؟', `${STDS} والمقاسات المترية الشائعة. تُطابَق المكافئات مثل ${XREF} مع هذه المقاسات.`],
    ['هل تصنعون مقاسات غير قياسية؟', 'نعم. أرسل المقاس المقيس أو الرسم مع الخامة والكمية، وسيراجعه المهندس ويرسل عرض سعر.'],
    ['كيف يتم الدفع والتسليم؟', `طلبات التصدير تُدفع بفاتورة عبر تحويل بنكي (T/T). الشرط المعتاد هو ${f.inc} بوسان، كوريا، ويمكننا أيضًا التسعير وفق FOB أو CIF أو DAP أو غيرها من شروط Incoterms — أخبرونا بالشرط والوجهة المطلوبين وسنُدرج الشحن في عرض السعر. نورّد إلى جميع أنحاء العالم.`],
    ['ماذا لو كانت القطعة معيبة؟', `نستبدل القطع المعيبة أو المرسلة خطأً مجانًا إذا أُبلغنا خلال ${f.days} أيام من الاستلام. لا تُرد المقاسات غير القياسية والخامات الخاصة المصنوعة حسب الطلب.`],
  ],
};

export const FAQ_T: Record<Lang, FaqDict> = { en, zh, 'zh-tw': zhTw, ja, de, es, fr, pt, ru, ar, hi, id, vi, th, tr, it, pl, ko };
