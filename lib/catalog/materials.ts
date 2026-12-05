// 공구 지식 베이스 — 피삭재 ISO 그룹 6종 + 강종별 가이드 + 공구 손상 유형.
//
// 출처: 초경 절삭공구 일반 기술 문헌의 표준 지침 (일반론). 공구 형상·코팅·설비 강성·고정 상태에 따라
// 결과가 달라지므로 "일반 지침 — 실가공 조건 확인 필요" 전제를 항상 유지한다.
// 가격·납기는 여기에도, 다른 어디에도 두지 않는다 — 담당자가 회신한다.

import type { FailureMode, MaterialInfo, MediaGuide } from './types';

export const MATERIALS: MaterialInfo[] = [
  { code: 'P', temp: '탄소강·합금강 (S45C, SCM440, SS400 등) · 생질 ~HRC 35', trait: '가장 일반적인 강재. 범용 드릴(TSD-G)·범용 엔드밀(TSE-G). 칩이 길게 이어지기 쉬워 칩 처리가 관건' },
  { code: 'M', temp: '스테인리스 (SUS304, SUS316, SUS420 등)', trait: '가공 경화·구성인선(칩이 날에 녹아 붙음)이 잘 생김. 날을 날카롭게, 이송을 멈추지 않게. 오일홀 드릴·SUS용 엔드밀(TSE-S)' },
  { code: 'K', temp: '주철 (FC250, FCD450 등)', trait: '칩이 잘게 부서져 다루기 쉬우나 연삭성 마모가 큼. 내마모 코팅. 범용 드릴·엔드밀' },
  { code: 'N', temp: '비철 (A6061, A7075, ADC12, 동·황동 C3604)', trait: '무르고 칩이 날에 들러붙기 쉬움. 고나선·광택 홈·날카로운 날(TSD-AL·TSE-AL). 고속 가공' },
  { code: 'S', temp: '내열합금·티타늄 (Inconel 718, Ti-6Al-4V)', trait: '열이 공구에 모여 마모·치핑이 빠름. 저속·강성 고정·충분한 절삭유. 내열합금 엔드밀(TSE-NT)' },
  { code: 'H', temp: '고경도강 (SKD11, SKD61 열처리 HRC 45~65)', trait: '경도가 높아 날 끝 강도가 중요. 고경도 엔드밀(TSE-H, 볼·코너R). 저이송·얕은 절입' },
];

export const MEDIA_GUIDE: MediaGuide[] = [
  { media: '탄소강·합금강', pattern: /S\s?45C|S\s?50C|SCM\s?4\d\d|SM\s?45C|SS\s?400|SNCM|탄소강|합금강|일반강|carbon steel|alloy steel|mild steel|炭素鋼|合金鋼|碳钢|合金钢|AISI\s?10\d\d|AISI\s?41\d\d|\b4140\b|\b1045\b|C45\b|42CrMo4/i, best: ['P'], avoid: [], note: 'ISO P 그룹 — 범용 드릴 TSD-G(3D·5D), 양산은 TSD-HF, 엔드밀 TSE-G' },
  { media: '스테인리스', pattern: /SUS\s?\d{3}|스테인리스|스텐|stainless|ステンレス|不锈钢|不鏽鋼|\b30[34]L?\b|\b316L?\b|1\.4301|1\.4404|X5CrNi/i, best: ['M'], avoid: [], note: 'ISO M 그룹 — 오일홀 드릴(TSD-G …C), SUS용 엔드밀 TSE-S. 이송을 멈추지 말 것(가공 경화)' },
  { media: '주철', pattern: /FC\s?\d{3}|FCD\s?\d{3}|주철|cast iron|ductile|GG\s?\d{2}|GGG|鋳鉄|铸铁|鑄鐵/i, best: ['K'], avoid: [], note: 'ISO K 그룹 — 범용 드릴 TSD-G, 엔드밀 TSE-G. 건식 가공도 가능(설비 조건 확인)' },
  { media: '알루미늄', pattern: /A\s?[1-7]\d{3}|ADC\s?\d{1,2}|알루미|aluminium|aluminum|アルミ|铝|鋁/i, best: ['N'], avoid: [], note: 'ISO N 그룹 — 비철 드릴 TSD-AL, 알루미늄 엔드밀 TSE-AL. 고속·고이송' },
  { media: '동·황동', pattern: /C\s?3604|C\s?1100|황동|동합금|구리|brass|copper|bronze|真鍮|銅|黄铜|紫铜|黃銅/i, best: ['N'], avoid: [], note: 'ISO N 그룹 — TSD-AL·TSE-AL. 황동은 날 끝 경사각이 작은 형상 권장(파고듦 방지) — 담당자 확인' },
  { media: '티타늄', pattern: /티타늄|Ti-?6Al-?4V|titanium|チタン|钛|鈦|\bTi\s?64\b|Gr\.?\s?5/i, best: ['S'], avoid: [], note: 'ISO S 그룹 — 내열합금 엔드밀 TSE-NT, 드릴은 오일홀 필수. 저속·충분한 절삭유' },
  { media: '인코넬·내열합금', pattern: /인코넬|inconel|Ni-?base|하스텔로이|hastelloy|インコネル|因科镍|镍基|\b718\b|\b625\b|wasp/i, best: ['S'], avoid: [], note: 'ISO S 그룹 — TSE-NT. 열이 공구로 몰려 마모가 빠르다 — 조건은 담당자가 시험 후 제안' },
  { media: '고경도강', pattern: /SKD\s?\d{1,2}|SKH|HRC\s?[4-6]\d|열처리|담금질|고경도|hardened|die steel|D2\b|H13\b|1\.2379|1\.2344|焼入れ|淬火|高硬度/i, best: ['H'], avoid: [], note: 'ISO H 그룹 — 고경도 엔드밀 TSE-H(스퀘어·볼·코너R). 드릴은 HRC 50 이하까지 — 그 이상은 담당자 확인' },
];

/**
 * 공구 손상·가공 불량 유형 10종 — 증상 → 원인 → 대책.
 * 항상 "가공 조건(피삭재·회전수·이송·절삭유·설비)과 사진을 주시면 담당자가 검토" 한 줄을 붙인다.
 */
export const FAILURE_MODES: FailureMode[] = [
  {
    name: '여유면 마모 (Flank Wear)',
    en: { name: 'Flank wear', cause: 'Cutting speed too high for the material, abrasive workpiece (cast iron, high-Si aluminium), worn coating', fix: 'Lower the cutting speed 10–20 %, use a wear-resistant coating, shorten the regrind interval' },
    pattern: /마모|닳|무뎌|수명.*짧|wear|worn|摩耗|磨损|磨損|Verschleiß|desgaste|usure|износ/i,
    symptom: '날 끝 여유면이 고르게 닳아 반짝이는 띠가 생김. 절삭 저항·소음 증가, 치수가 점점 작아짐',
    cause: '피삭재에 비해 절삭속도 과대, 연삭성 피삭재(주철·고규소 알루미늄), 코팅 마모',
    fix: '절삭속도 10~20% 낮춤, 내마모 코팅 공구, 재연마 주기 단축',
  },
  {
    name: '치핑 (Chipping)',
    en: { name: 'Chipping', cause: 'Vibration or weak clamping, feed too high at entry, interrupted cut, runout', fix: 'Reduce feed at entry, improve clamping rigidity and runout (≤0.01 mm), honed cutting edge' },
    pattern: /치핑|이빨.*나|날.*깨|이 빠|chip(?:ped|ping)|欠け|崩刃|崩缺|Ausbruch|astillad|écaill|скол/i,
    symptom: '날 끝이 작게 이가 빠지듯 깨짐. 가공면에 줄무늬·버 발생',
    cause: '진동·고정 불량, 진입 시 과이송, 단속 절삭, 공구 흔들림(런아웃)',
    fix: '진입 이송 감속, 척킹 강성·런아웃 개선(0.01mm 이하), 호닝 처리된 날',
  },
  {
    name: '공구 파손 (Breakage)',
    en: { name: 'Tool breakage', cause: 'Chip packing in the flutes, excessive feed, misalignment, sudden hard spot, insufficient coolant in deep holes', fix: 'Use peck/coolant-through drilling, lower feed, check alignment, choose a shorter tool (3D instead of 5D)' },
    pattern: /부러|파손|절손|깨졌|break|broke|snap|折損|折断|断刀|Bruch|rotura|rupture|поломк/i,
    symptom: '공구가 부러짐. 드릴은 구멍 안에 박히는 경우가 많음',
    cause: '홈 속 칩 막힘, 과이송, 축 정렬 불량, 경질 개재물, 심공에서 절삭유 부족',
    fix: '오일홀·스텝(펙) 가공, 이송 감속, 정렬 확인, 더 짧은 공구(5D→3D) 선택',
  },
  {
    name: '구성인선 (Built-up Edge)',
    en: { name: 'Built-up edge', cause: 'Low cutting speed on sticky materials (stainless, aluminium, low-carbon steel), poor coolant', fix: 'Raise cutting speed, use a sharp polished edge and suitable coating, increase coolant concentration' },
    pattern: /구성인선|들러붙|용착|녹아.*붙|built-?up|BUE|構成刃先|溶着|积屑瘤|積屑瘤|Aufbauschneide|filo recrecido|arête rapportée|нарост/i,
    symptom: '날 끝에 피삭재가 녹아 붙어 덩어리가 생김. 가공면이 뜯긴 듯 거칠어짐',
    cause: '끈적한 피삭재(스테인리스·알루미늄·저탄소강)에서 절삭속도 부족, 절삭유 부족',
    fix: '절삭속도 높임, 날카롭고 광택 처리된 날·적합 코팅, 절삭유 농도 높임',
  },
  {
    name: '칩 막힘 (Chip Packing)',
    en: { name: 'Chip packing', cause: 'Long chips in deep holes, no through-coolant, too high feed for flute capacity', fix: 'Coolant-through drill, peck cycle, adjust feed to break chips, high-helix tool for aluminium' },
    pattern: /칩.*막|칩.*엉|칩.*감|chip.*(?:pack|clog|jam)|切りくず.*詰|切屑.*堵|排屑/i,
    symptom: '칩이 홈에 꽉 차서 배출되지 않음, 소리가 커지고 결국 파손',
    cause: '심공에서 긴 칩, 내부 급유 없음, 홈 용량에 비해 과이송',
    fix: '오일홀 드릴, 스텝(펙) 사이클, 칩이 끊기도록 이송 조정, 비철은 고나선 공구',
  },
  {
    name: '떨림·채터 (Chatter)',
    en: { name: 'Chatter / vibration', cause: 'Overhang too long, weak workholding, spindle speed at a resonance', fix: 'Shorten overhang, use a shorter-flute tool, change spindle speed ±10 %, unequal-pitch end mill' },
    pattern: /떨림|진동|채터|소음|chatter|vibrat|びびり|振動|振纹|颤振|Rattern|vibración|broutage|вибрац/i,
    symptom: '가공 중 높은 소리, 가공면에 일정 간격 물결 무늬',
    cause: '돌출 길이 과대, 공작물 고정 약함, 공진 회전수',
    fix: '돌출 줄이기, 날장 짧은 공구, 회전수 ±10% 조정, 부등분할 엔드밀',
  },
  {
    name: '구멍 확대·진원도 불량 (Oversize / Out-of-round Hole)',
    en: { name: 'Oversize or out-of-round hole', cause: 'Runout, uneven point grind, no centre spot, worn margin', fix: 'Spot-drill first (90°), runout ≤0.01 mm, double-margin drill (TSD-PR), finish with a reamer (TSR)' },
    pattern: /구멍.*(?:커|크|타원|진원)|오버사이즈|진원도|oversize|out.?of.?round|穴.*拡大|真円度|孔径.*大|圆度/i,
    symptom: '구멍 지름이 공차보다 크거나 타원형',
    cause: '공구 흔들림(런아웃), 날 끝 연삭 불균일, 센터 없이 진입, 마진 마모',
    fix: '센터 드릴(90°) 선가공, 런아웃 0.01mm 이하, 더블마진 드릴(TSD-PR), 리머(TSR)로 마무리',
  },
  {
    name: '버 과다 (Burr)',
    en: { name: 'Excessive burr', cause: 'Worn edge, feed too high at exit, ductile material', fix: 'Reduce feed at breakthrough, re-sharpen, chamfer with a spot drill, step drill for simultaneous chamfering' },
    pattern: /버\b|버가|거스러|burr|バリ|毛刺|Grat|rebaba|bavure|заусен/i,
    symptom: '구멍 출구·가공면 모서리에 거스러미가 크게 남음',
    cause: '날 마모, 관통 시 과이송, 연성이 큰 피삭재',
    fix: '관통 직전 이송 감속, 재연마, 스팟 드릴로 모따기, 스텝 드릴로 동시 모따기',
  },
  {
    name: '표면 거칠기 불량 (Poor Surface Finish)',
    en: { name: 'Poor surface finish', cause: 'Built-up edge, chatter, worn edge, feed per tooth too high', fix: 'Lower feed per tooth, raise cutting speed, more flutes for finishing, fresh edge' },
    pattern: /표면.*거|면.*안 좋|조도|거칠기|surface.*(?:rough|finish)|面粗さ|粗糙度|表面.*差|Oberfläche|rugosidad|état de surface|шероховат/i,
    symptom: '가공면이 거칠거나 뜯긴 자국',
    cause: '구성인선, 떨림, 날 마모, 날당 이송 과대',
    fix: '날당 이송 낮춤, 절삭속도 높임, 다날 공구로 정삭, 새 날 사용',
  },
  {
    name: '열 균열·소성 변형 (Thermal Crack / Deformation)',
    en: { name: 'Thermal cracking or plastic deformation', cause: 'Heat concentration in heat-resistant alloys or hardened steel, intermittent coolant', fix: 'Lower cutting speed, steady flood or through-coolant (or fully dry — avoid on/off), heat-resistant coating' },
    pattern: /열.*균열|변형|녹았|타버|변색|thermal|crack|deform|熱亀裂|塑性変形|热裂|变形|Wärmeriss|grieta térmica|fissure thermique|термотрещ/i,
    symptom: '날 끝에 가는 균열 또는 날 끝이 눌려 뭉개짐, 변색',
    cause: '내열합금·고경도강에서 열 집중, 절삭유 단속(켰다 껐다)',
    fix: '절삭속도 낮춤, 절삭유 연속 공급(또는 완전 건식 — 단속 금지), 내열 코팅',
  },
];
