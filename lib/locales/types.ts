// 언어 사전 스키마 — 모든 언어 파일(lib/locales/*.ts)이 이 Dict를 구현한다.
// 키가 빠지면 tsc가 잡는다. «키워드» 마크는 렌더 시 오렌지 볼드로 파싱된다.
//
// 작성 원칙 (2026-10-28, 수출 전용 사이트):
//  - 각 언어는 번역투가 아니라 그 시장의 구매 담당자·설비 엔지니어가 실제로 쓰는 표현으로 쓴다.
//    (예: 독일 "Angebot anfordern", 브라질 "Solicitar cotação", 러시아 "Запросить КП")
//  - 치수 표기는 각 시장 관행을 따른다 (ID × 단면/두께, mm 기본. AS568 시장은 inch 병기 안내).
//  - 가격·납기·재고 문구는 어느 언어에도 두지 않는다 — 담당자가 회신한다.
//  - 담당자에게 가는 초안·사유는 한국어(lib/locales/ko.ts)로 보낸다 — 담당자는 한국 공장에 있다. 화면에는 고객 언어.

import type { GrooveResult, WeightResult } from '../calc';

export type { GrooveResult, WeightResult };

export interface AdviceEntry {
  tx: string;
  ch: string[];
}

export type GrooveAppLabels = Record<GrooveResult['application'], string>;

export interface Dict {
  /** URL 코드 — 로컬 폴백이 지식 베이스(한국어/영어) 선택·플레이스홀더에 쓴다 */
  lang: string;
  /** 언어 자기 이름 (언어 선택 메뉴) — 예: Deutsch, 日本語 */
  langName: string;
  /** 언어 선택 메뉴·푸터 목록 라벨 */
  langsLabel: string;
  /** 검색엔진·공유 카드용 제목·설명 */
  metaTitle: string;
  metaDesc: string;

  brand: string;
  nav1: string; nav4: string;
  /** 첫 화면 제목 — 1줄 · 2줄(«{logo}» 자리에 로고) · 그 아래 설명 (2026-11-29 B안) */
  h1a: string; h1b: string; h1sub: string;
  /** 첫 화면 약속 1줄 — 숫자는 FACTS에서 */
  trust1: string; trust2: string;
  secureShort: string;
  ph: string;
  attach: string; send: string; drop: string;
  secure: string;
  ariaAsk: string; ariaRemove: string; ariaLang: string;
  formErr: string;
  footPrivacy: string; footTerms: string;
  /** 동의 2종 — 수집·이용 / 국외 이전 (둘 다 필수, 서버가 확인·기록) */
  consentUse: string; consentXfer: string; consentLink: string;
  steps: string[]; drag: string; searching: string;
  pause: string; play: string;
  /** 답변 근거 표시 — 내부 수치(confidence) 대신 고객이 이해할 수 있는 판단 근거 */
  basisLabel: string;
  basisSpec: string; basisMulti: string; basisPhoto: string; basisAdvice: string; basisEsc: string;
  dimId: string; dimW: string; matLabel: string; matHint: string; qty: string; pcs: string;
  /** 규격은 확인됐지만 재질·수량·사용 환경이 빠졌을 때 (규칙 기반 응답) */
  askInfo: { found: string; need: string; mat: string; qty: string; env: string };
  specLine: (n: string, src: string | null) => string;
  srcPdf: (n: string) => string;
  srcDxf: (n: string) => string;
  srcMeas: (i: number, w: number) => string;
  srcInput: (i: number, w: number) => string;
  srcPhoto: string;
  /** 표준표 패턴 참고치(verified:false) 근거 — specLine의 src 자리에 들어가는 명사구 */
  srcUnverified: string;
  /** 견적 요청 — 가격·납기는 담당자가 회신 */
  quoteReq: string; quoteNote: string; quoteWhy: string;
  quoteDraft: (items: string[]) => string;
  recon: (i: number, w: number) => string;
  reconSrc: (s: string) => string;
  multiLine: (n: number) => string;
  th1: string; th2: string; th3: string;
  photoLine: string;
  photoAsk: string;
  advSteam: AdviceEntry; advOil: AdviceEntry; advHeat: AdviceEntry;
  advFood: AdviceEntry; advSemi: AdviceEntry; advDef: AdviceEntry;
  advGrooveAsk: AdviceEntry; advDimsAsk: AdviceEntry;
  /** 거래 조건 — 결제·인도 조건(EXW)·반품. 금액·기간은 말하지 않는다 */
  advTerms: AdviceEntry;
  /** 기술 계산·고장 진단 템플릿 (로컬 폴백) */
  failAdvice: (name: string, cause: string, fix: string) => AdviceEntry;
  grooveAdvice: (name: string | null, g: GrooveResult) => AdviceEntry;
  weightAdvice: (name: string | null, r: WeightResult) => AdviceEntry;
  xrefAdvice: (name: string, refs: string[]) => AdviceEntry;
  escLine: string;
  why: string;
  rMeas: (i: number, w: number) => string;
  rInput: string;
  rSpec: string;
  rDraw: string;
  dMeas: (i: number, w: number) => string;
  dInput: (i: number, w: number) => string;
  dSpec: (r: string) => string;
  dDraw: (n: string) => string;
  draftLabel: string;
  fCo: string; fCoPh: string; fNm: string; fEm: string; fPh: string;
  fPr: string; fPrA: string; fPrB: string; escBtn: string;
  sla: string;
  ticketLine: string; ticketSla: string; ticketDirect: string;
  eDwg: string; eBad: string;
  eSize: (n: string, l: string) => string;
  eMax: string;
  eSend: string;
  /** 접수 전송 실패 안내 · 선택 입력 표시 · 전송 중 버튼 */
  eTicket: string; optional: string; sending: string;
  gloTitle: string; gloLead: string;
  gloOver1: string; gloOver2: string;
  mapFail: string;
  footCo: string; footParent: string; footContactTbd: string; footHours: string;
  footLegal: string;
}

/** 홈 설계 용도 라벨 — 언어 파일이 자기 표현으로 채운다 */
export const appOf = (g: GrooveResult, m: GrooveAppLabels): string => m[g.application];

/** 홈 범위 표기 공용 — "2.93–3.18" */
export const rng = (a: [number, number], sep = '–'): string => `${a[0]}${sep}${a[1]}`;
