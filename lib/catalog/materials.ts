// 재질 지식 베이스 — 재질 8종 특성 + 매체별 적합성 매트릭스 + 고장 유형 12종.
//
// 출처: 엘라스토머 일반 기술 문헌의 표준 지침 (일반론). 2026-10-28 AI 자체 검토로 온도 범위·오존 균열 재질을 정정
// (대표 결정: "기술은 AI가 알아서"). 컴파운드마다 달라지므로 "일반 지침 — 실사용 조건(농도·온도·압력) 확인 필요"
// 전제를 항상 유지한다. 8종 재질은 전부 자체 생산이다 (상비/대응 구분 없음).
// 가격·납기는 여기에도, 다른 어디에도 두지 않는다 — 담당자가 회신한다.

import type { FailureMode, MaterialInfo, MediaGuide } from './types';

export const MATERIALS: MaterialInfo[] = [
  { code: 'NBR', temp: '−30 ~ +100 ℃ (단시간 +120)', trait: '광유·작동유 범용 1순위. 내마모 양호. 오존·직사광·케톤·글리콜계 브레이크액 약함' },
  { code: 'FKM', temp: '−20 ~ +200 ℃ (저온 등급 −40)', trait: '내열·내유·내약품 고성능. 연료·고온 배관. 증기·온수·케톤·아민·인산에스테르 작동유 약함' },
  { code: 'VMQ', temp: '−55 ~ +200 ℃', trait: '식품·제약 실적, 넓은 온도역, 내오존 우수. 기계적 강도·내마모 약함 (정적 실링 위주), 광유·증기 비권장' },
  { code: 'EPDM', temp: '−50 ~ +150 ℃ (과산화물 가교, 증기 ~+180)', trait: '증기·온수·옥외 내후·글리콜계 브레이크액. 광유·연료 절대 불가' },
  { code: 'HNBR', temp: '−30 ~ +150 ℃', trait: 'NBR보다 내열·내오존 우수, 내마모·내압, 급감압 대응. 냉매(HFC) 실적' },
  { code: 'FVMQ', temp: '−60 ~ +200 ℃', trait: '저온과 내유·내연료를 동시에 (항공유 등). 기계적 강도 약함 — 정적 실링 위주' },
  { code: 'PTFE', temp: '−200 ~ +260 ℃', trait: '저마찰·거의 모든 약품에 내성. 탄성 없음 — 백업링·엔캡슐레이티드(피복) 형태로 쓴다' },
  { code: 'FFKM', temp: '−20 ~ +320 ℃ (등급별 상이)', trait: '극한 내열·내약품. 반도체 공정·플라즈마·고진공. 공정 가스 종류에 따라 컴파운드 등급이 갈린다' },
];

export const MEDIA_GUIDE: MediaGuide[] = [
  {
    media: 'steam',
    pattern: /증기|스팀|steam|蒸気|スチーム|蒸汽/i,
    best: ['EPDM', 'FFKM'], avoid: ['NBR', 'FKM'],
    note: '증기·온수 환경은 EPDM 단일 권장. NBR·FKM은 가수분해로 열화. 180℃ 초과 고압 증기는 FFKM 검토',
  },
  {
    media: 'hot_water',
    pattern: /온수|열수|hot ?water|温水|热水/i,
    best: ['EPDM'], avoid: ['NBR'],
    note: '80℃ 이상 온수는 EPDM. 음용수 라인은 위생 인증 컴파운드 여부 확인',
  },
  {
    media: 'mineral_oil',
    pattern: /광유|작동유|유압|기름|오일|hydraulic|mineral ?oil|oil|油圧|作動油|オイル|液压|矿物油/i,
    best: ['NBR', 'FKM', 'HNBR'], avoid: ['EPDM'],
    note: '광유·작동유는 기본 NBR(~100℃). 100~150℃는 HNBR, 그 이상이거나 첨가제 공격성이 크면 FKM. EPDM은 광유에 팽윤 — 절대 불가',
  },
  {
    media: 'fuel',
    pattern: /연료|가솔린|경유|등유|fuel|gasoline|diesel|燃料|ガソリン|汽油|柴油/i,
    best: ['FKM', 'FVMQ'], avoid: ['EPDM', 'VMQ'],
    note: '연료계는 FKM 표준. 저온 시동성이 필요하면 FVMQ. 알코올 혼합 연료는 컴파운드 등급 확인',
  },
  {
    media: 'food',
    pattern: /식품|음료|위생|food|sanitary|食品|饮料/i,
    best: ['VMQ', 'EPDM'], avoid: [],
    note: '식품 설비는 VMQ 표준(FDA 등급 확인). 온수 세척(CIP/SIP)이 잦으면 EPDM 병행 검토',
  },
  {
    media: 'high_temp',
    pattern: /고온|내열|high ?temp|heat|高温|耐熱|耐热/i,
    best: ['FKM', 'FFKM', 'VMQ'], avoid: ['NBR'],
    note: '~200℃는 FKM(내유 겸비), 무유(無油) 정적 실링은 VMQ도 후보. 250℃ 초과는 FFKM',
  },
  {
    media: 'low_temp',
    pattern: /저온|극저온|low ?temp|cryo|低温/i,
    best: ['VMQ', 'FVMQ', 'EPDM'], avoid: ['FKM'],
    note: '−40℃ 이하는 VMQ(−55℃)·FVMQ(−60℃). 내유가 함께 필요하면 FVMQ 또는 저온 FKM 등급(−40℃). 표준 FKM은 −20℃ 전후가 한계',
  },
  {
    media: 'ozone_weather',
    pattern: /오존|옥외|자외선|내후|ozone|outdoor|weather|uv|オゾン|屋外|臭氧|户外/i,
    best: ['EPDM', 'FKM', 'VMQ'], avoid: ['NBR'],
    note: '옥외·오존 환경은 EPDM. NBR은 오존 크랙 발생',
  },
  {
    media: 'acid_chemical',
    pattern: /산|알칼리|약품|용제|케톤|acid|alkali|chemical|solvent|ketone|酸|薬品|溶剤|化学品/i,
    best: ['FKM', 'FFKM', 'PTFE'], avoid: ['NBR'],
    note: '산·약품은 농도·온도에 따라 크게 갈림 — FKM 기본, 강공격성(케톤·아민·고농도)은 FFKM/PTFE. 매체명·농도·온도를 받아 확인 후 회신 권장',
  },
  {
    media: 'refrigerant',
    pattern: /냉매|냉동|refrigerant|R134|R410|R32|HFC|冷媒|制冷剂/i,
    best: ['HNBR', 'NBR'], avoid: ['EPDM'],
    note: 'HFC 냉매+POE 오일은 HNBR 실적 다수. 냉매 종류·압축기 오일 확인 필요 (급감압 폼도 검토)',
  },
  {
    media: 'brake_fluid',
    pattern: /브레이크|글리콜|brake|glycol|ブレーキ|刹车/i,
    best: ['EPDM'], avoid: ['NBR', 'FKM'],
    note: '글리콜계 브레이크액은 EPDM 전용. 광유계 그리스와 혼용 시 급속 열화 — 조립유 확인 필수',
  },
  {
    media: 'semiconductor',
    pattern: /반도체|플라즈마|챔버|진공|semiconductor|plasma|chamber|vacuum|半導体|半导体|真空/i,
    best: ['FFKM'], avoid: [],
    note: '반도체 공정(플라즈마·고진공·고온)은 FFKM. 공정 가스(CF4·O2·NF3·Cl2 등)·온도·진공도에 따라 컴파운드 등급이 갈리므로 확인 후 규격 확정',
  },
];

/**
 * 오링 고장 유형 12종 — 증상 → 원인 → 대책.
 * 2026-10-27 결정: AI가 원인·대책까지 답한다 (이전 보수 정책 폐지).
 * 항상 "사진·사용 조건(매체·온도·압력) 확인 후 담당자 검토 권장" 한 줄을 붙인다.
 */
export const FAILURE_MODES: FailureMode[] = [
  {
    name: '압축영구줄음 (Compression Set)',
    en: { name: 'Compression set', cause: 'Operating temperature above the compound\'s limit, excessive squeeze, or the compound\'s heat-resistance limit', fix: 'Move to a more heat-resistant compound (NBR → HNBR/FKM), redesign the squeeze (static 15–30%), shorten the replacement interval' },
    pattern: /납작|눌린|복원|찌그러|영구\s*줄음|compression ?set|へたり|压缩永久变形|永久变形/i,
    symptom: '단면이 납작하게 눌린 채 복원되지 않음. 시간이 지나며 누설 시작',
    cause: '허용 온도 초과 사용, 과도한 압축률, 재질 내열 한계',
    fix: '내열 상위 재질(NBR→HNBR/FKM), 압축률 재설계(정적 15~30%), 교체 주기 단축',
  },
  {
    name: '압출·물림 (Extrusion & Nibbling)',
    en: { name: 'Extrusion and nibbling', cause: 'High pressure (typically above about 7 MPa) pushes the ring into the groove clearance; hardness too low or clearance too large', fix: 'Add a back-up ring, use a harder (90 Shore A) compound, reduce the clearance' },
    pattern: /압출|물림|뜯겨|물어뜯|모서리.*뜯|extrusion|nibbl|はみ出し|挤出|擠出|啃咬|Extrusion|ausgefranst|extrusión|mordid|extrudé|grignot|extrusão|mordid|выдавл|выкраш|انبثاق|تآكل الحواف|एक्सट्रूज़न|कटा|ekstrusi|tergigit|đùn|bị cắn|รีดออก|แหว่ง|ekstrüzyon|kemiril|estrusion|sfrangiat|wyciśni|wyszczerbi/i,
    symptom: '저압측 모서리가 물어뜯긴 듯 뜯겨나감',
    cause: '고압(대략 7MPa 이상)에서 그루브 틈새(clearance)로 밀려나옴. 경도 부족 또는 틈새 과대',
    fix: '백업링 추가, 고경도(90A) 컴파운드, 틈새 축소',
  },
  {
    name: '급감압 파열 (Explosive Decompression)',
    en: { name: 'Explosive decompression', cause: 'High-pressure gas permeates the ring, then expands inside it on rapid depressurisation', fix: 'Use an ED-resistant HNBR/FKM compound, control the depressurisation rate' },
    pattern: /급감압|감압|물집|기포|파열|explosive|decompression|blister|減圧|急减压|起泡/i,
    symptom: '표면에 물집·균열, 단면 내부 파열',
    cause: '고압 가스 침투 후 급격한 감압으로 내부 가스 팽창',
    fix: '급감압 대응(ED-resistant) HNBR/FKM 컴파운드, 감압 속도 제어',
  },
  {
    name: '화학적 열화 (Chemical Degradation)',
    en: { name: 'Chemical degradation', cause: 'Medium and compound are incompatible (e.g. EPDM in mineral oil, NBR in ketones)', fix: 'Re-select the compound with the media-compatibility table; verify the medium\'s composition' },
    pattern: /부풀|팽윤|부푼|연화|물렁|끈적|녹아|swell|swollen|soft|sticky|膨潤|膨胀|膨脹|发粘|变软|quoll|gequollen|aufgequollen|klebrig|hinch|pegajos|gonfl|collant|inchou|pegajos|разбух|набух|липк|انتفخ|لزج|फूल|चिपचिप|mengembang|lengket|trương nở|phồng|dính|บวม|เหนียว|şişti|şişme|yapışkan|gonfiat|appiccicos|spęczni|napęczni|lepk/i,
    symptom: '팽윤(부풀음)·연화 또는 경화·수축, 표면 끈적임',
    cause: '매체와 재질 비적합 (예: EPDM+광유, NBR+케톤)',
    fix: '매체 적합성 매트릭스로 재질 재선정, 매체 성분 확인',
  },
  {
    name: '열 열화 (Thermal Degradation)',
    en: { name: 'Thermal degradation', cause: 'Continuous service temperature above the compound\'s limit', fix: 'Use a more heat-resistant compound (FKM/FFKM), shield the ring from the heat source' },
    pattern: /딱딱|경화|굳|광택|방사상|탄성.*잃|hard(en)?|brittle|thermal|硬化|硬くな|变硬|脆化|verhärtet|spröde|endureci|quebradiz|durci|cassant|endureceu|quebradiç|затвердел|хрупк|تصلب|هش|सख्त|भंगुर|mengeras|rapuh|cứng|giòn|แข็ง|เปราะ|sertleşti|kırılgan|indurit|fragil|stwardnia|krusz/i,
    symptom: '경화·광택·방사상 균열, 탄성 상실',
    cause: '연속 사용 온도 초과',
    fix: '내열 상위 재질(FKM/FFKM), 열원 차폐',
  },
  {
    name: '마모 (Abrasion)',
    en: { name: 'Abrasion', cause: 'Poor lubrication or rough mating surface on a reciprocating/rotating part', fix: 'Use an abrasion-resistant compound (HNBR, consider polyurethane), improve lubrication and surface finish' },
    pattern: /마모|닳|편평|abrasi|wear|摩耗|磨损|磨損|Verschleiß|abgenutzt|desgast|usure|usé|desgaste|износ|истир|تآكل|बाल|घिस|aus|haus|mòn|สึก|aşınm|usura|zużyci|starcie/i,
    symptom: '운동면 접촉부의 편평한 마모 흔적',
    cause: '왕복·회전 운동부의 윤활 부족, 표면 조도 불량',
    fix: '내마모 재질(HNBR·우레탄 검토), 윤활 개선, 상대면 조도 개선',
  },
  {
    name: '조립 손상 (Installation Damage)',
    en: { name: 'Installation damage', cause: 'Cut on threads or sharp edges during assembly, dry assembly, or installed twisted', fix: 'Use an assembly sleeve or lead-in chamfer, assembly lubricant, re-check the size' },
    pattern: /조립|절단|찢|비틀|끼울\s*때|install|cut|torn|twist|組み付け|组装|撕裂/i,
    symptom: '한 곳의 절단·찢김·비틀림 흔적, 조립 직후 누설',
    cause: '나사산·모서리 통과 시 손상, 윤활 없는 조립, 비틀린 상태 조립',
    fix: '조립 지그·테이퍼 안내면, 조립 윤활제, 사이즈 재확인',
  },
  {
    name: '나선 파손 (Spiral Failure)',
    en: { name: 'Spiral failure', cause: 'The cross-section rolls and twists in a long-stroke reciprocating seal: eccentricity, low hardness, poor lubrication', fix: 'Use a harder compound, consider an X-ring, improve lubrication and alignment' },
    pattern: /나선|스파이럴|spiral|螺旋/i,
    symptom: '표면에 나선형 절단 자국 (주로 긴 스트로크 왕복부)',
    cause: '단면이 구르며 비틀림 — 편심, 낮은 경도, 윤활 부족',
    fix: '고경도 컴파운드, X-링 검토, 윤활·정렬 개선',
  },
  {
    name: '오존·내후 균열 (Ozone / Weather Cracking)',
    en: { name: 'Ozone / weather cracking', cause: 'Ozone or UV exposure while stretched, in storage or in service — typical of NBR, which has low ozone resistance', fix: 'Use an ozone-resistant compound (EPDM, FKM, VMQ or HNBR), never store or install the ring stretched, keep it in opaque packaging away from electric motors' },
    pattern: /오존|잔금|실금|자외선|햇빛|옥외|ozone|crack|亀裂|ひび|臭氧|龟裂|龜裂|裂纹|Ozon|Riss|grieta|ozono|fissur|craquel|trinca|rachad|озон|трещин|أوزون|تشقق|ओज़ोन|दरार|retak|ozon|nứt|rạn|แตกลาย|รอยร้าว|çatlak|crepa|screpol|pękni|spękan/i,
    symptom: '늘어난 방향과 직각으로 가는 잔금이 표면 전체에 생김. 사용 전 보관품에도 발생',
    cause: '오존·자외선 노출 + 인장 상태 보관/조립 (내오존성이 낮은 NBR에서 흔함)',
    fix: 'EPDM·FKM·VMQ·HNBR 등 내오존 재질, 늘어난 상태로 보관·조립 금지, 차광 포장·전동기 근처 보관 금지',
  },
  {
    name: '플라즈마·방사 침식 (Plasma / Radiation Erosion)',
    en: { name: 'Plasma / radiation erosion', cause: 'The compound decomposes under plasma, ozone or radiation (beyond the limits of FKM/VMQ)', fix: 'Use a plasma-grade FFKM matched to the process gas, manage the replacement interval' },
    pattern: /플라즈마|침식|파티클|분진|가루|plasma|erosion|particle|プラズマ|等离子|颗粒|粉末/i,
    symptom: '표면이 거칠어지고 파티클 발생, 질량 감소, 챔버 오염',
    cause: '플라즈마·오존·방사선 환경에서 재질이 분해 (FKM·VMQ 한계 초과)',
    fix: '플라즈마 등급 FFKM, 공정 가스 종류에 맞는 컴파운드 선정, 교체 주기 관리',
  },
  {
    name: '저온 누설 (Low-Temperature Leakage)',
    en: { name: 'Low-temperature leakage', cause: 'The compound shrinks and stiffens below its low-temperature limit (standard FKM about −20 °C, NBR about −30 °C)', fix: 'Use a low-temperature compound (VMQ −55 °C, FVMQ −60 °C, low-temperature FKM grade −40 °C), increase the squeeze' },
    pattern: /저온|영하|겨울|추울\s*때|cold|low ?temp|freez|低温|寒冷|冬/i,
    symptom: '온도가 내려가면 누설, 올라가면 멈춤. 손상 흔적 없음',
    cause: '재질 저온 한계 이하에서 수축·경화 (표준 FKM 약 −20℃, NBR 약 −30℃)',
    fix: '저온 재질(VMQ −55℃ · FVMQ −60℃ · 저온 FKM 등급 −40℃), 압축률 상향',
  },
  {
    name: '표면 오염·블루밍 (Blooming / Contamination)',
    en: { name: 'Blooming / surface contamination', cause: 'Compound ingredients (wax, cure residues) migrating to the surface, or reaction products with the medium', fix: 'Use a low-migration compound for the application (food/semiconductor grade), check the cleaning process, improve storage conditions' },
    pattern: /블루밍|하얀\s*가루|백화|분말|얼룩|변색|bloom|white ?powder|discolor|ブルーム|白粉|变色/i,
    symptom: '표면에 흰 가루·얼룩·변색, 접촉면 오염',
    cause: '배합 성분(왁스·가류 잔류물)의 표면 이행, 또는 매체와의 반응 생성물',
    fix: '용도별 저이행 컴파운드(식품·반도체 등급), 세정 공정 확인, 보관 조건 개선',
  },
];
