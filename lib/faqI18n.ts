// 홈 화면 자주 묻는 질문 — 공개 4개 언어(ko·en·ja·zh). FAQPage 구조화 데이터로도 나간다.
// 회사 사실(MOQ·인도 조건·교환 기한)은 lib/facts.ts에서 받는다. 가격·납기·재고 숫자와 생산 파트너사 이름은 쓰지 않는다.
// 미공개 언어는 영어를 쓴다 (주소가 만들어지지 않으므로 화면에 나가지 않는다).

import { ALL_LANGS, type Lang } from '@/lib/i18n';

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

const ko: FaqDict = {
  title: '자주 묻는 질문',
  sub: '주문 · 공구 선정 · 결제와 배송',
  items: f => [
    ['견적은 어떻게 받나요?', '위 입력창에 품번, 구멍 치수(예: ⌀8.5 깊이 40), 피삭재, 도면·사진을 넣어 주세요. AI 견적 엔지니어가 맞는 공구를 확인하고, «견적 요청»을 누르면 담당자가 가격·납기를 메일로 회신합니다.'],
    ['최소 주문 수량은요?', `${f.moq}자루부터 주문할 수 있습니다. 양산 물량도 받습니다.`],
    ['어떤 공구를 만드나요?', '초경 드릴(범용·오일홀·고이송·비철·깊은구멍 MQL·센터), 엔드밀(범용·스테인리스·고경도·내열합금·알루미늄, 스퀘어·볼·코너R), H7 리머입니다. 표준품과 도면 특주 모두 가능합니다.'],
    ['어떤 소재를 가공할 수 있나요?', `ISO 513의 ${f.n}개 피삭재 그룹 전부입니다 — 강(P), 스테인리스(M), 주철(K), 알루미늄·동(N), 내열합금·티타늄(S), 고경도강(H).`],
    ['절삭 조건도 알려 주나요?', '네. 공구 종류·직경·피삭재를 알려 주시면 절삭속도·회전수·이송 시작값을 바로 계산해 드립니다. 설비 강성·돌출 길이·절삭유에 따라 시험 가공 후 조정이 필요합니다.'],
    ['결제와 배송은요?', `국내는 세금계산서 + 계좌이체, 수출은 인보이스 + 해외 송금(T/T)입니다. 인도 조건은 ${f.inc}(공장 인도) 기본이며, 운송이 필요하면 견적 요청 때 말씀해 주세요.`],
    ['불량이면 어떻게 하나요?', `불량·오배송은 수령 ${f.days}일 내 알려 주시면 무상 교환합니다. 도면 특주 공구는 반품이 어렵습니다.`],
  ],
};

const en: FaqDict = {
  title: 'Frequently asked questions',
  sub: 'Ordering, tool selection, payment and delivery.',
  items: f => [
    ['How do I get a quote?', 'Type a part number, a hole size (e.g. Ø8.5, 40 mm deep), the workpiece material, or drop a drawing or photo into the box above. The AI quoting engineer confirms the right tool; press “Request quote” and an engineer replies by e-mail with price and lead time.'],
    ['What is the minimum order?', `${f.moq} piece. Volume orders are welcome too.`],
    ['Which tools do you make?', 'Solid carbide drills (general, through-coolant, high-feed, non-ferrous, deep-hole MQL, spot), end mills (general, stainless, hardened steel, heat-resistant alloys, aluminium — square, ball and corner radius) and H7 reamers. Standard tools and custom tools to drawing.'],
    ['Which materials can they cut?', `All ${f.n} ISO 513 workpiece groups — steel (P), stainless (M), cast iron (K), aluminium and copper (N), heat-resistant alloys and titanium (S), hardened steel (H).`],
    ['Can you give cutting data?', 'Yes. Tell us the tool type, diameter and workpiece and the AI calculates starting cutting speed, spindle speed and feed. Adjust after a test cut for your machine, overhang and coolant.'],
    ['How do payment and delivery work?', `Export orders are invoiced and paid by bank transfer (T/T). Delivery is ${f.inc} by default; other Incoterms are quoted on request — tell us the term and destination.`],
    ['What if a tool is defective?', `Defective or mis-shipped tools are replaced free of charge if reported within ${f.days} days of receipt. Custom tools made to your drawing cannot be returned.`],
  ],
};

const ja: FaqDict = {
  title: 'よくある質問',
  sub: '注文・工具選定・支払いと配送',
  items: f => [
    ['見積はどうすれば取れますか？', '上の入力欄に品番、穴寸法（例: φ8.5 深さ40）、被削材、図面・写真を入れてください。AI見積エンジニアが適した工具を確認し、「見積依頼」を押すと担当者が価格・納期をメールで返信します。'],
    ['最小注文数は？', `${f.moq}本から注文できます。量産数量も承ります。`],
    ['どんな工具がありますか？', '超硬ドリル（汎用・オイルホール・高送り・非鉄・深穴MQL・センター）、エンドミル（汎用・ステンレス・高硬度・耐熱合金・アルミ、スクエア・ボール・コーナーR）、H7リーマです。標準品と図面特注のどちらも可能です。'],
    ['どんな材料を加工できますか？', `ISO 513の${f.n}つの被削材グループすべてです — 鋼(P)、ステンレス(M)、鋳鉄(K)、アルミ・銅(N)、耐熱合金・チタン(S)、高硬度鋼(H)。`],
    ['切削条件も教えてもらえますか？', 'はい。工具の種類・直径・被削材を教えていただければ、切削速度・回転数・送りの初期値をすぐに計算します。機械剛性・突き出し・切削油に合わせて試し削り後に調整してください。'],
    ['支払いと配送は？', `輸出はインボイス+海外送金（T/T）です。引渡し条件は${f.inc}（工場渡し）が基本で、輸送が必要な場合は見積依頼時にお知らせください。`],
    ['不良品の場合は？', `不良・誤配送は受領後${f.days}日以内にご連絡いただければ無償交換します。図面特注品は返品できません。`],
  ],
};

const zh: FaqDict = {
  title: '常见问题',
  sub: '订购、刀具选型、付款与交货',
  items: f => [
    ['怎样获取报价？', '在上方输入框填写型号、孔尺寸（例：φ8.5 深 40）、被加工材料，或直接拖入图纸、照片。AI 报价工程师确认合适的刀具后，点击“申请报价”，工程师会通过邮件回复价格和交期。'],
    ['最小起订量是多少？', `${f.moq} 支起订，也接受批量订单。`],
    ['有哪些刀具？', '硬质合金钻头（通用、内冷、高进给、有色金属、深孔 MQL、定心）、立铣刀（通用、不锈钢、高硬度、耐热合金、铝用，平头·球头·圆角）和 H7 铰刀。标准品和按图定制都可以。'],
    ['能加工哪些材料？', `ISO 513 的全部 ${f.n} 个材料组 — 钢(P)、不锈钢(M)、铸铁(K)、铝·铜(N)、耐热合金·钛(S)、高硬度钢(H)。`],
    ['能提供切削参数吗？', '可以。告诉我们刀具类型、直径和材料，AI 会算出切削速度、转速和进给的起始值。请根据机床刚性、悬伸和冷却情况试切后调整。'],
    ['付款和交货方式？', `出口订单以发票 + 电汇（T/T）结算。交货条件默认 ${f.inc}（工厂交货），如需运输请在询价时说明。`],
    ['收到不良品怎么办？', `不良品或错发在收货后 ${f.days} 天内告知即可免费更换。按图定制的刀具不可退货。`],
  ],
};

const PUBLIC: Partial<Record<Lang, FaqDict>> = { ko, en, ja, zh };

export const FAQ_T = Object.fromEntries(ALL_LANGS.map(l => [l, PUBLIC[l] ?? en])) as Record<Lang, FaqDict>;
