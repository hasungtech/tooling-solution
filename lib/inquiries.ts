// 백오피스 문의 저장 (Upstash) — 견적 요청 1건 = inq:<접수번호> JSON, 목록은 inq:index (시각 순).
// 연락처가 들어 있으므로 /admin(비밀번호)에서만 읽는다. 마지막 수정 후 400일 지나면 자동 삭제 (개인정보처리방침: 마지막 회신 후 1년).
import { hasSharedStore, upstash } from './ratelimit';
import type { TicketLine } from './inquiryServer';
import type { InquiryReview } from './reviewAI';

export type InquiryStatus = 'new' | 'drafting' | 'replied' | 'won' | 'hold';
export const STATUS_KO: Record<InquiryStatus, string> = { new: '신규', drafting: '회신 작성 중', replied: '회신 완료', won: '수주', hold: '보류' };

export interface QuoteItem { desc: string; qty: number; price: number }
export type Currency = 'KRW' | 'USD' | 'JPY' | 'CNY' | 'EUR';
/**
 * 견적. 담당자는 단가를 원화(base 'KRW')로 넣고, PI 통화와 «적용 환율»(1 통화 = rate 원)을 정하면 PI에 환산돼 들어간다 (대표 결정 2026-11-29).
 * 실시간 환율로 자동 환산하지 않는다 — 환율은 담당자가 정한 값만 쓴다. base가 없는 예전 견적은 단가가 이미 PI 통화다.
 */
/** incoterm: 인도 조건 (비우면 EXW Busan) — 고객이 CIF·DAP 등을 원하면 담당자가 적는다 (예: «DAP Hamburg, Germany») */
export interface Quote { items: QuoteItem[]; leadTime: string; note: string; validDays: number; currency: Currency; base?: 'KRW'; rate?: number; incoterm?: string }
export const DEFAULT_INCOTERM = 'EXW Busan, Korea';
/** 견적의 인도 조건 — 전체 문구와 약어(EXW·FOB·CIF·DAP…) */
export function incotermOf(q: Pick<Quote, 'incoterm'>): { full: string; short: string; isDefault: boolean } {
  const full = (q.incoterm ?? '').trim() || DEFAULT_INCOTERM;
  const m = full.match(/^(EXW|FCA|FAS|FOB|CFR|CNF|CIF|CPT|CIP|DAP|DPU|DAT|DDP|DDU)\b/i);
  return { full, short: m ? m[1].toUpperCase() : 'Incoterms', isDefault: full === DEFAULT_INCOTERM };
}
export interface InquiryFile { name: string; size: number; url?: string; attached: boolean }

export interface Inquiry {
  no: string;
  ts: string;
  lang: string;
  lang_name: string;
  country: string;
  form: { company: string; name: string; email: string; phone: string; pref: string; address?: string };
  context: { query: string; why: string; draft: string; thread: string };
  files: InquiryFile[];
  test?: boolean;
  /** 고객 문의서 줄 (접수 때 그대로) — 관리자 상세의 «요청 품목» 표 */
  lines?: TicketLine[];
  /** 견적 전에 확인할 것 (규칙으로 뽑음 — lib/inquiryServer.ts ticketChecks) */
  checks?: string[];
  /** 접수 직후 AI 전수 검토 (참고용) */
  review?: InquiryReview;
  reviewError?: string;
  /** 사이트 문의가 아니라 담당자가 백오피스에서 직접 만든 건 (메일·전화로 받은 주문 등) */
  manual?: boolean;
  status: InquiryStatus;
  updatedAt: string;
  quote?: Quote;
  /** AI가 만든(또는 담당자가 고친) 회신 초안 */
  draft?: {
    subject: string; body: string; piNo: string; at: string;
    /** 담당자용 한국어본 (원본) — 고객에게 보내지 않는다.
     *  stale: 고객용을 직접 고친 뒤 한국어로 다시 옮기지 않음 · dirty: 한국어를 고친 뒤 고객용에 아직 반영하지 않음 */
    ko?: { subject: string; body: string; stale?: boolean; dirty?: boolean };
  };
  sent?: { at: string; subject: string; piNo: string; to: string; messageId?: string; kind?: FollowKind }[];
  /** 회사 메일함에서 자동으로 붙인 고객 답장 (lib/inbox.ts) */
  replies?: CustomerReply[];
  /** 자동 팔로업·만료 안내 초안 (lib/followup.ts) — 담당자가 확인 후 보낸다 */
  followup?: { kind: FollowKind; subject: string; body: string; ko: { subject: string; body: string }; at: string };
  /** 이미 처리한 팔로업 종류 (보냈거나 담당자가 건너뜀) */
  followDone?: FollowKind[];
  /** 선적 서류 (CI·PL) 입력값 — 총중량은 포장 후 담당자가 넣는다 */
  ship?: ShipInfo;
}

export type FollowKind = 'nudge1' | 'nudge2' | 'expiring' | 'expired';
export const FOLLOW_KO: Record<FollowKind, string> = {
  nudge1: '1차 팔로업 (회신 3일 뒤)', nudge2: '2차 팔로업 (회신 7일 뒤)', expiring: '견적 만료 임박 안내', expired: '견적 만료 — 재견적 안내',
};

export interface CustomerReply {
  id: string; at: string; from: string; subject: string; text: string;
  /** AI 요약 (한국어, 담당자용) */
  summaryKo?: string;
  intent?: 'order' | 'question' | 'change' | 'decline' | 'other';
  /** AI가 추천하는 상태 — 자동으로 바꾸지 않는다 */
  suggest?: InquiryStatus | null;
  todoKo?: string[];
}

export interface ShipInfo {
  cartons: number; grossKg: number; dims: string; shipDate: string; hs: string; marks: string; at: string;
}

const KEEP_SEC = 400 * 86400;
const key = (no: string) => `inq:${no}`;

export async function saveInquiry(q: Inquiry): Promise<void> {
  if (!hasSharedStore()) return;
  await upstash([
    ['SET', key(q.no), JSON.stringify(q), 'EX', KEEP_SEC],
    ['ZADD', 'inq:index', Date.parse(q.ts) || Date.now(), q.no],
  ]);
}

/** 통화별 마지막 «적용 환율»(1 통화 = n 원) — 다음 견적 입력칸에 미리 채운다 */
export async function getLastRates(): Promise<Partial<Record<Currency, number>>> {
  if (!hasSharedStore()) return {};
  const cs: Currency[] = ['USD', 'JPY', 'CNY', 'EUR'];
  const r = await upstash(cs.map(c => ['GET', `pi:rate:${c}`]));
  const out: Partial<Record<Currency, number>> = {};
  cs.forEach((c, i) => { const v = Number(r?.[i]); if (v > 0) out[c] = v; });
  return out;
}
export async function setLastRate(c: Currency, rate: number): Promise<void> {
  if (!hasSharedStore() || c === 'KRW' || !(rate > 0)) return;
  await upstash([['SET', `pi:rate:${c}`, rate]]);
}

export async function getInquiry(no: string): Promise<Inquiry | null> {
  if (!hasSharedStore() || !/^(?:TS|OR)-\d{8}-[A-Z0-9]{4}$/.test(no)) return null;
  const r = await upstash([['GET', key(no)]]);
  try { return r?.[0] ? (JSON.parse(String(r[0])) as Inquiry) : null; } catch { return null; }
}

export async function updateInquiry(no: string, patch: Partial<Inquiry>): Promise<Inquiry | null> {
  const cur = await getInquiry(no);
  if (!cur) return null;
  const next: Inquiry = { ...cur, ...patch, updatedAt: new Date().toISOString() };
  await saveInquiry(next);
  return next;
}

export async function listInquiries(limit = 100): Promise<Inquiry[]> {
  if (!hasSharedStore()) return [];
  const ids = await upstash([['ZREVRANGE', 'inq:index', 0, limit - 1]]);
  const nos = ((ids?.[0] as string[] | null) ?? []).filter(Boolean);
  if (!nos.length) return [];
  const res = await upstash(nos.map(n => ['GET', key(n)]));
  const out: Inquiry[] = [];
  const gone: string[] = [];
  (res ?? []).forEach((v, i) => {
    if (!v) { gone.push(nos[i]); return; }
    try { out.push(JSON.parse(String(v)) as Inquiry); } catch { /* 깨진 기록은 건너뜀 */ }
  });
  if (gone.length) await upstash([['ZREM', 'inq:index', ...gone]]); // 보관 기간이 지나 지워진 기록은 목록에서도 뺀다
  return out;
}

/** PI 번호 — 접수번호에서 (TS-20261127-AB12 → PI-20261127-AB12) */
export const piNoOf = (no: string) => no.replace(/^(?:TS|OR)-/, 'PI-');
