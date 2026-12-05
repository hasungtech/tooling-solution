// 가이드 허브(재질 가이드 · 고장 진단 · 홈 설계 · 규격 찾기) 화면 문구 — 언어별 파일 lib/hub/<lang>.ts.
// 문자열 안의 {code} {moq} {n} {temp} {cs} 자리표시자는 fmt()가 채운다 (번역해도 자리표시자는 그대로 둔다).
// 숫자·형번·재질 코드(NBR 등)·표준명은 번역하지 않는다. 가격·납기·재고·금형 정보는 쓰지 않는다.

export interface HubMaterial { name: string; temp: string; summary: string; strengths: string[]; limits: string[]; uses: string[] }
export interface HubFailure { name: string; symptom: string; cause: string; fix: string }

export type MediaKey = 'steam' | 'hot_water' | 'mineral_oil' | 'fuel' | 'food' | 'high_temp' | 'low_temp' | 'ozone_weather' | 'acid_chemical' | 'refrigerant' | 'brake_fluid' | 'semiconductor';

export type GlossaryKey = 'squeeze' | 'gland_fill' | 'stretch' | 'cross_section' | 'inside_diameter' | 'durometer' | 'compression_set' | 'extrusion' | 'rgd' | 'swell' | 'dash_number' | 'static_dynamic' | 'backup_ring' | 'compound';

export interface HubDict {
  home: string;
  guides: string;
  nav: { materials: string; failure: string; groove: string; finder: string };
  /** 가이드 허브(/guides) 메타 제목·설명 — {n} = 재질 수 (FACTS) */
  guidesMeta: { title: string; desc: string };
  /** 매체별 질문형 가이드 (/guides/media/<slug>) — {medium}=names[매체], {first}=첫 권장 재질, {best}/{others}/{avoid}=재질 목록(sep로 연결), {moq}=FACTS */
  /** 규격 환산 비교 페이지 (/guides/convert) — {as}/{iso}=두께 예시(카탈로그 계산), {count}=CATALOG_COUNT, {n}·{moq}=FACTS */
  convert: {
    metaTitle: string; metaDesc: string; nav: string; h1: string; lead: string;
    glanceH: string; colStd: string; colEx: string; colCount: string; colCs: string; colId: string;
    csH: string; csSub: string; exH: string; exSub: string; colSize: string; colDims: string; colEquiv: string; none: string;
    stepsH: string; steps: string[]; finderCta: string; faqH: string; q1: string; a1: string; q2: string; a2: string; q3: string; a3: string;
  };
  /** 용어집 (/guides/glossary) — {count}=용어 수. 숫자·치수는 쓰지 않는다 (정의만, 수치는 링크된 가이드에서) */
  glossary: {
    metaTitle: string; metaDesc: string; nav: string; h1: string; lead: string; more: string;
    terms: Record<GlossaryKey, { term: string; def: string }>;
  };
  /** 오링 홈 계산기 (/tools/groove-calculator) — 계산은 lib/calc grooveDesign, {stretch}=내경 늘림 % */
  gcalc: {
    metaTitle: string; metaDesc: string; nav: string; h1: string; h1sub: string; lead: string;
    appLabel: string; idLabel: string; resultsH: string; fill: string; grooveDia: string; grooveDiaNote: string; invalid: string;
  };
  /** 재질×매체 호환표 (/guides/compatibility) — {m}=매체 수, {n}=재질 수(FACTS), {moq}=FACTS. 칸 값은 MEDIA_GUIDE best·avoid 그대로 (새 등급 없음) */
  compat: {
    metaTitle: string; metaDesc: string; nav: string; h1: string; lead: string; colMedium: string;
    best: string; avoid: string; none: string; legendH: string; legend: string; print: string;
    q1: string; a1: string; q2: string; a2: string;
  };
  /** 오링 치수 재는 법 (/guides/measure) — {key}{id}{cs}{od}=카탈로그 예(AS568-214, 계산), {moq}=FACTS */
  measure: {
    metaTitle: string; metaDesc: string; nav: string; h1: string; lead: string; toolsH: string; tools: string;
    stepsH: string; steps: string[]; exampleH: string; example: string; tipsH: string; tips: string[]; finder: string;
    q1: string; a1: string; q2: string; a2: string;
  };
  /** 재질 맞비교 (/guides/vs/<a>-vs-<b>) — {a}{b}{x}=재질 코드, {ta}{tb}=온도(lib/hub materials), {list}=사용 금지 매체(MEDIA_GUIDE) */
  vs: {
    metaTitle: string; metaDesc: string; indexH: string; h1: string; lead: string;
    rowTemp: string; rowStrengths: string; rowLimits: string; rowUses: string; mediaH: string;
    pick: string; pickNone: string; faqQ: string; faqAvoid: string; faqNoAvoid: string;
  };
  mediaPage: {
    names: Record<MediaKey, string>;
    metaTitle: string; metaDesc: string; metaDescNoAvoid: string; eyebrow: string; h1: string;
    answer: string; also: string; avoid: string; noteH: string; compareH: string; faqH: string;
    q1: string; q2: string; q3: string; a3: string; quote: string; othersH: string; indexH: string; sep: string;
  };
  askBoxCta: string;
  materials: {
    metaTitle: string; metaDesc: string; h1: string; h1sub: string; lead: string;
    compoundsH: string; colCompound: string; colTemp: string; colBest: string;
    mediaH: string; mediaSub: string; colMedium: string; colRec: string; colAvoid: string; colNote: string;
    askTitle: string; askText: string; askEx: string;
    page: {
      metaTitle: string; metaDesc: string; eyebrow: string; h1: string; tempLabel: string; tempNote: string;
      quote: string; sizes: string; note: string; strengthsH: string; limitsH: string; usesH: string;
      mediaH: string; mediaSub: string; recommended: string; avoid: string; recOrder: string; others: string; guide: string;
      askTitle: string; askText: string; askEx: string;
    };
    items: Record<'NBR' | 'FKM' | 'VMQ' | 'EPDM' | 'HNBR' | 'FVMQ' | 'PTFE' | 'FFKM', HubMaterial>;
    media: Record<MediaKey, { label: string; note: string }>;
  };
  failure: {
    metaTitle: string; metaDesc: string; h1: string; h1sub: string; lead: string;
    symptomH: string; causeH: string; fixH: string;
    askTitle: string; askText: string; askEx: string;
    /** lib/catalog/materials.ts FAILURE_MODES와 같은 순서 12개 */
    modes: HubFailure[];
  };
  groove: {
    metaTitle: string; metaDesc: string; h1: string; h1sub: string; lead: string;
    tableH: string; tableSub: string; colCs: string; colSqueeze: string; colDepth: string; colWidth: string;
    apps: { static_radial: string; face: string; dynamic: string };
    notesH: string; notes: string[];
    askTitle: string; askText: string; askEx: string;
  };
  finder: {
    metaTitle: string; metaDesc: string; h1: string; h1sub: string; lead: string;
    idLabel: string; csLabel: string; unit: string; mm: string; inch: string;
    resultsH: string; colStd: string; colSize: string; colDims: string; colDiff: string;
    same: string; close: string; none: string; hint: string;
    howH: string; how: string[];
  };
}

/** 자리표시자 채우기 — fmt('{code} O-rings', { code: 'FKM' }) */
export const fmt = (s: string, v: Record<string, string | number> = {}): string =>
  s.replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k]) : m));
