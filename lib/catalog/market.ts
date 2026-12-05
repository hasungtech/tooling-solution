// 세계 주요 제조사·유통사 초경 공구 라인업 ↔ Tooling Solution 시리즈 대조표 (2026-12-05 조사, 각 사 공개 자료 기준).
//
// 쓰임: 내부 참고 + AI 프롬프트(고객이 타사 시리즈명을 말하면 같은 용도의 자사 시리즈로 안내).
// 규칙: 고객 화면·답변에 타사 상표를 되풀이하지 않는다 (lib/ai/prompt.ts 절대 규칙 7).
// 시리즈명은 각 사 상표다. 대조는 «용도가 같은 계열»이라는 뜻이지 성능·치수 동등을 보증하지 않는다.

export const MAKERS = [
  'Sandvik Coromant', 'Kennametal', 'ISCAR', 'OSG', 'Mitsubishi Materials', 'YG-1',
  'Walter', 'Guhring', 'Seco', 'Nachi', 'Harvey/Helical', 'MAPAL',
  // 2026-12-05 3차: 유통 플랫폼·일본 금형 전문사
  'MISUMI', 'MOLDINO', 'NS TOOL', 'Union Tool',
] as const;
export type Maker = (typeof MAKERS)[number];

export interface MarketRow {
  family: '드릴' | '엔드밀' | '리머';
  app: string;
  /** 우리 시리즈 (없으면 '미취급 — …') */
  ours: string;
  /** 새로 만든 시리즈인지 (2026-12-05 대조 후 추가) */
  added?: boolean;
  makers: Partial<Record<Maker, string>>;
}

export const MARKET: MarketRow[] = [
  // ── 드릴 ──
  { family: '드릴', app: '범용 3~5D (일반·오일홀)', ours: 'TSD-G 3D·5D',
    makers: { 'Sandvik Coromant': 'CoroDrill 860-GM', Kennametal: 'GOdrill · Kenna Universal', ISCAR: 'SCD-ACP3N/5N · Flash SCD-ACP FL', OSG: 'ADO 3D·5D · AD 2D·4D', 'Mitsubishi Materials': 'MVE/MVS · DVAS · MPS1', 'YG-1': 'Dream Drill General · Pro', Walter: 'DC160 Advance', Guhring: 'RT 100 U · RT 100 XF', Seco: 'Feedmax SD203A', Nachi: 'AQUA Drill EX' } },
  { family: '드릴', app: '중간 깊이 8~12D', ours: 'TSD-G 8DC·12DC', added: true,
    makers: { 'Sandvik Coromant': 'CoroDrill 860 (~8xD)', Kennametal: 'KenDrill HP 12xD', ISCAR: 'SCD-ACP8N', OSG: 'ADO 8D·10D', Walter: 'DC160 8·12xD', Nachi: 'AQUA Drill EX Oil-Hole 8D' } },
  { family: '드릴', app: '고이송·양산', ours: 'TSD-HF',
    makers: { Kennametal: 'KenDrill HPX', ISCAR: 'SCCD (3날)', 'YG-1': 'Dream Drill High Feed', Guhring: 'RT 100 HF', Seco: 'Feedmax-P', Nachi: 'AQUA Drill EX Power Feed · Oil-Hole 3 Flutes' } },
  { family: '드릴', app: '심공 15~50D', ours: 'TSD-DH 10~30D',
    makers: { 'Sandvik Coromant': 'CoroDrill 861 (~30xD)', Kennametal: 'KenDrill HP 15xD', ISCAR: 'SCD-SXC 16~50xD', OSG: 'ADO 15~50D', 'Mitsubishi Materials': 'MVS 롱 (~30xD)', 'YG-1': 'Dream Drill MQL 10~40xD', Walter: 'DC170 Supreme (~30xD)', Guhring: 'RT 100 T', Nachi: 'AQUA Drill EX Oil-Hole Long' } },
  { family: '드릴', app: '심공용 파일럿', ours: 'TSD-PR',
    makers: { OSG: 'ADO-PLT', 'Mitsubishi Materials': 'PILOT-MVS', Nachi: 'AQUA Drill EX Pilot' } },
  { family: '드릴', app: '스테인리스 전용', ours: 'TSD-SU', added: true,
    makers: { OSG: 'ADO-SUS', 'Mitsubishi Materials': 'MMS', 'YG-1': 'Dream Drill INOX', Guhring: 'RT 100 InoxPro', Seco: 'Feedmax-MS' } },
  { family: '드릴', app: '내열합금·티타늄 전용', ours: 'TSD-NT', added: true,
    makers: { 'Sandvik Coromant': 'CoroDrill 860-SM · 860-SD', Kennametal: 'KenDrill TF', 'Mitsubishi Materials': 'DSAS · DSAE', Seco: 'Feedmax (HRSA용)' } },
  { family: '드릴', app: '알루미늄·비철', ours: 'TSD-AL',
    makers: { 'Sandvik Coromant': 'CoroDrill 860-NM', Kennametal: 'KenDrill TX · HPS', 'Mitsubishi Materials': 'MNS · MAE/MAS', 'YG-1': 'Dream Drill Alu' } },
  { family: '드릴', app: '고경도강 (HRC 50↑)', ours: 'TSD-HD', added: true,
    makers: { 'Sandvik Coromant': 'CoroDrill R840 (~60HRC)', 'Mitsubishi Materials': 'MHS', 'YG-1': 'Dream Drill High Hardened', Nachi: 'AQUA Drill EX 3 Flutes Hard' } },
  { family: '드릴', app: '평저 (180°)', ours: 'TSD-FB', added: true,
    makers: { OSG: 'ADF · ADFO', 'Mitsubishi Materials': 'DFAS · MFE', 'YG-1': 'Dream Drill Flat Bottom', Walter: 'DC118 Supreme', Nachi: 'AQUA Drill EX Flat' } },
  { family: '드릴', app: '마이크로 (⌀3 미만)', ours: 'TSD-MC', added: true,
    makers: { 'Sandvik Coromant': 'CoroDrill 862 · 462', ISCAR: 'SCD-AP4/AP6', OSG: 'ADO-MICRO · AD-MICRO', 'Mitsubishi Materials': 'MSE · MICRO MGS', Walter: 'DB130 · DB133', Nachi: 'AQUA Drill EX Oil-Hole 소경' } },
  { family: '드릴', app: '센터·NC 스팟', ours: 'TSD-C',
    makers: { OSG: 'AD-LDS', 'Mitsubishi Materials': 'DLE', 'YG-1': 'NC-Spotting', Nachi: 'AQUA Drill EX Starting' } },
  { family: '드릴', app: '탭 하공 + 면취 일체', ours: 'TSD-ST', added: true,
    makers: { 'Sandvik Coromant': 'CoroDrill 860 면취 일체형' } },
  { family: '드릴', app: '복합재(CFRP)·다이아몬드', ours: '미취급 — 다이아몬드 코팅·PCD는 특주 문의',
    makers: { Kennametal: 'B516H0', ISCAR: 'SCD-CVD · SCD-WPCD/FNPCD', 'YG-1': 'Dream Drill CFRP' } },
  // ── 엔드밀 ──
  { family: '엔드밀', app: '범용 4날', ours: 'TSE-G',
    makers: { 'Sandvik Coromant': 'CoroMill Dura', Kennametal: 'HARVI I TE', ISCAR: 'EC-E4L-CF', 'Mitsubishi Materials': 'MS Plus · VQ4MVM', 'YG-1': '4G Mill · V7 Plus', Walter: 'MC232 Perform · Prototyp Advance', 'Harvey/Helical': 'HEV-5' } },
  { family: '엔드밀', app: '다이내믹(트로코이달) 다날', ours: 'TSE-HP', added: true,
    makers: { 'Sandvik Coromant': 'CoroMill Dura (다이내믹)', Kennametal: 'HARVI III · HARVI IV', ISCAR: 'EC-E7/H7-CF', OSG: 'HY-PRO CARB VGM', 'YG-1': 'V7 Plus A 6날' } },
  { family: '엔드밀', app: '황삭 칩 분할', ours: 'TSE-RF', added: true,
    makers: { 'Sandvik Coromant': 'CoroMill Plura 황삭(칩브레이커)', ISCAR: 'ECP-H4L-CFR · ECP-H7-CF', 'Mitsubishi Materials': 'VQJCS/VQLCS · VFSFPR', 'YG-1': 'X-Speed Rougher', Walter: 'MC319/MC320 Advance', Seco: 'Jabro-Solid2 JS564/565' } },
  { family: '엔드밀', app: '스테인리스', ours: 'TSE-S',
    makers: { ISCAR: 'ECY-S5', 'Mitsubishi Materials': 'VQ (SMART MIRACLE)', 'YG-1': 'TitaNox-Power · V7 Mill Inox', 'Harvey/Helical': '스테인리스·내열합금 전용군' } },
  { family: '엔드밀', app: '내열합금·티타늄', ours: 'TSE-NT',
    makers: { 'Sandvik Coromant': 'CoroMill Plura ISO S · Gannet', Kennametal: 'HARVI III Aero', ISCAR: 'ECK-H7/9-CFR', 'Mitsubishi Materials': 'VQN · VQT5MVRB', Walter: 'MC377 Advance · MD377 Supreme', 'YG-1': 'TitaNox-Power' } },
  { family: '엔드밀', app: '고경도 스퀘어·코너R', ours: 'TSE-H SQ4·CR4',
    makers: { 'Sandvik Coromant': 'CoroMill Plura 고경도 (43~63HRC)', OSG: 'AE-MS-H · AE-MSS-H · AE-ML-H', 'Mitsubishi Materials': 'IMPACT MIRACLE (VFR) · Revolution', 'YG-1': 'X5070 · X1-EH', Walter: 'ISO H Advance' } },
  { family: '엔드밀', app: '고경도 볼', ours: 'TSE-H B2',
    makers: { 'Sandvik Coromant': 'CoroMill Plura ball nose', OSG: 'AE-BD-H · AE-BM-H', 'Mitsubishi Materials': 'VF4MB · VF2XLB', 'YG-1': 'X5070 볼' } },
  { family: '엔드밀', app: '롱넥 (깊은 리브)', ours: 'TSE-LN', added: true,
    makers: { OSG: 'AE-LNBD-H', 'Mitsubishi Materials': 'VQ3XL/VQ4XL · VF2XL', 'YG-1': 'X5070 롱넥', 'Harvey/Helical': 'Reduced Neck 계열' } },
  { family: '엔드밀', app: '고이송', ours: 'TSE-HF', added: true,
    makers: { 'Sandvik Coromant': 'CoroMill Plura 고이송 정면', OSG: 'AE-HFE-H', 'Mitsubishi Materials': 'VFFDRB', 'YG-1': 'X5070 High Feed · YG HF4', Seco: 'Jabro-HFM JHF181' } },
  { family: '엔드밀', app: '알루미늄', ours: 'TSE-AL',
    makers: { 'Sandvik Coromant': 'CoroMill Plura 비철 대용량', 'Mitsubishi Materials': 'Alimaster · CSRA', 'YG-1': 'Alu-Power HPC', Seco: 'Jabro JH421', 'Harvey/Helical': 'H45AL' } },
  { family: '엔드밀', app: '마이크로 (⌀1 미만)', ours: 'TSE-MC', added: true,
    makers: { 'Sandvik Coromant': 'CoroMill Plura 마이크로가공', 'YG-1': '미니어처 엔드밀', Seco: 'JM500 · JM100', 'Harvey/Helical': 'Harvey 미니어처' } },
  { family: '엔드밀', app: '5축 배럴·코니컬·롤리팝', ours: 'TSE-BR', added: true,
    makers: { 'Sandvik Coromant': 'CoroMill Plura barrel · conical · lollipop', 'Mitsubishi Materials': 'VQT6UR · VQ4WB', 'Harvey/Helical': 'Multi-Axis Finishers' } },
  { family: '엔드밀', app: '면취·디버링', ours: 'TSE-CH', added: true,
    makers: { MISUMI: '면취 커터 분류', ISCAR: 'ECF · ECD', 'Mitsubishi Materials': 'VC2C', 'Harvey/Helical': 'Chamfer Mills' } },
  { family: '엔드밀', app: '나사 밀링', ours: 'TSE-TM', added: true,
    makers: { 'Sandvik Coromant': 'CoroMill Plura R217 threadmill', OSG: 'AT-2 · Thread Mill 시리즈' } },
  { family: '엔드밀', app: '흑연·경취재(다이아몬드)', ours: '미취급 — 다이아몬드 코팅은 특주 문의',
    makers: { 'Mitsubishi Materials': 'DF · DC 시리즈', 'YG-1': 'D-Power Graphite', 'Sandvik Coromant': 'CoroMill Plura 복합재' } },
  // ── 리머 ──
  { family: '리머', app: 'H7 범용 (직선·나선)', ours: 'TSR-ST · TSR-HX',
    makers: { 'Sandvik Coromant': 'CoroReamer 835 PF/MF', Guhring: 'HR 500', MAPAL: 'FixReam FXR' } },
  { family: '리머', app: '주철·알루미늄 전용', ours: 'TSR-ST·HX (피삭재 지정 특주)',
    makers: { Guhring: 'HR 500 Cast · HR 500 Alu' } },
  { family: '리머', app: '드릴 리머 (하공 없이 H7)', ours: 'TSR-DR', added: true,
    makers: { ISCAR: 'SCDR' } },
  // ── 3차 (2026-12-05): 미스미 분류·일본 금형 전문사 대조 ──
  { family: '엔드밀', app: '금형 롱넥 소경 (볼·코너R)', ours: 'TSE-LN',
    makers: { MOLDINO: 'EPDBE 딥볼 · EPDRE 딥래디어스', 'NS TOOL': 'MHR230R · MHRH430R', 'Union Tool': 'UDCLRS · UDCLB', MISUMI: '롱넥 엔드밀 분류' } },
  { family: '엔드밀', app: '고경도 CBN 정삭', ours: '미취급 — CBN은 특주 문의',
    makers: { MOLDINO: 'Epoch CBN 슈퍼볼 · CBN-EHB', 'NS TOOL': 'CBN 스퀘어', 'Union Tool': 'CBN-LRF4000' } },
  { family: '드릴', app: '볼트 자리 카운터보어', ours: 'TSD-CB', added: true,
    makers: { MISUMI: '볼트용 카운터보어 드릴 분류', 'Harvey/Helical': 'Counterbores' } },
  { family: '드릴', app: '카운터싱크 90°', ours: 'TSD-CS', added: true,
    makers: { MISUMI: '카운터싱크 분류', 'Harvey/Helical': 'Countersinks' } },
  { family: '드릴', app: '센터 드릴 60°', ours: 'TSD-CT', added: true,
    makers: { MISUMI: '센터 드릴 분류', Nachi: '센터 드릴', OSG: '센터 드릴' } },
  { family: '드릴', app: '반달 평저 (경사면 진입)', ours: 'TSD-HR', added: true,
    makers: { MISUMI: '하프라운드 드릴 분류' } },
  { family: '드릴', app: '건드릴 (초심공)', ours: 'TSD-GD', added: true,
    makers: { Guhring: 'EB 100 · EB 80', MISUMI: '건드릴 분류' } },
  { family: '엔드밀', app: '키홈 (폭 공차)', ours: 'TSE-KW', added: true,
    makers: { MISUMI: '키홈 엔드밀 분류', 'Harvey/Helical': 'Keyway (폭 공차형)' } },
  { family: '엔드밀', app: '테이퍼 (금형 구배)', ours: 'TSE-TP', added: true,
    makers: { MISUMI: '테이퍼 엔드밀 분류', MOLDINO: '테이퍼 넥·리브 계열', 'NS TOOL': '테이퍼 넥 계열', 'Harvey/Helical': 'Tapered End Mills' } },
  { family: '엔드밀', app: '각인 (인그레이빙)', ours: 'TSE-EG', added: true,
    makers: { MISUMI: '각인 커터 분류', 'Harvey/Helical': 'Engraving Cutters' } },
  { family: '엔드밀', app: 'T홈', ours: 'TSE-TS', added: true,
    makers: { MISUMI: 'T홈 커터 분류', 'Harvey/Helical': 'T-Slot Cutters' } },
  { family: '엔드밀', app: '키시트·측면 홈 (우드러프)', ours: 'TSE-KS', added: true,
    makers: { MISUMI: '키시트 커터 분류', 'Harvey/Helical': 'Keyseat Cutters' } },
  { family: '엔드밀', app: '도브테일', ours: 'TSE-DV', added: true,
    makers: { MISUMI: '도브테일 커터 분류', 'Harvey/Helical': 'Dovetail Cutters' } },
  { family: '엔드밀', app: '언더컷 (롤리팝)', ours: 'TSE-UC', added: true,
    makers: { MISUMI: '언더컷 분류', 'Harvey/Helical': 'Undercutting End Mills' } },
  { family: '엔드밀', app: '코너 라운딩 (볼록 R)', ours: 'TSE-RD', added: true,
    makers: { MISUMI: '코너 라운딩 분류', 'Harvey/Helical': 'Corner Rounding End Mills' } },
  { family: '엔드밀', app: '드릴밀 90°', ours: 'TSE-DM', added: true,
    makers: { 'Harvey/Helical': 'Drill/Mills' } },
  { family: '엔드밀', app: '수지·비철 1날', ours: 'TSE-SF', added: true,
    makers: { MISUMI: '1날 엔드밀 분류', 'Harvey/Helical': 'Single Flute (플라스틱)' } },
  { family: '리머', app: '소경 보링바', ours: 'TSR-BB', added: true,
    makers: { MOLDINO: 'Micro Step Borer 계열', MISUMI: '보링바 분류' } },
];
