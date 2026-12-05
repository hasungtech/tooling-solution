// 회신 뒤 자동 챙기기 (순수 로직) — 2026-11-29 대표 결정 «전부 자동으로»
//
// · 팔로업: 고객에게 견적(PI)을 보낸 뒤 답장이 없으면 3일째 1차, 7일째 2차 초안
// · 유효기간: 처음 보낸 날 + 견적 유효일. 만료 5일 전 «곧 만료» 초안, 지나면 «만료 — 재견적» 초안
// · 같은 날 여러 개가 겹치면 하나로 (만료 > 만료 임박 > 2차 > 1차) — 만료 안내가 팔로업을 겸한다
// · 고객이 답장했거나 상태가 «회신 완료»가 아니면(수주·보류 등) 팔로업하지 않는다
// · 메일은 자동으로 보내지 않는다 — 초안만 만들고 담당자가 확인 후 보낸다
import type { FollowKind, Inquiry } from './inquiries';

const DAY = 86400_000;
export const NUDGE_DAYS: Record<'nudge1' | 'nudge2', number> = { nudge1: 3, nudge2: 7 };
export const EXPIRING_DAYS = 5;
export const STALE_NEW_HOURS = 24;

/** 견적을 처음 보낸 때 (팔로업 메일 제외) */
export function firstQuoteSent(inq: Inquiry): string | null {
  return inq.sent?.find(s => !s.kind)?.at ?? null;
}

/** 견적 유효기간 끝 (ISO) — 아직 안 보냈으면 null */
export function validUntil(inq: Inquiry): Date | null {
  const at = firstQuoteSent(inq);
  if (!at || !inq.quote) return null;
  return new Date(Date.parse(at) + inq.quote.validDays * DAY);
}

export type Expiry = { state: 'ok' | 'expiring' | 'expired'; until: Date; daysLeft: number } | null;
export function expiryOf(inq: Inquiry, now = new Date()): Expiry {
  const until = validUntil(inq);
  if (!until) return null;
  const daysLeft = Math.ceil((until.getTime() - now.getTime()) / DAY);
  return { state: daysLeft <= 0 ? 'expired' : daysLeft <= EXPIRING_DAYS ? 'expiring' : 'ok', until, daysLeft };
}

/** 마지막으로 고객에게 보낸 때 이후 고객 답장이 있었나 */
export function customerAnswered(inq: Inquiry): boolean {
  const last = inq.sent?.at(-1)?.at;
  if (!last) return false;
  return (inq.replies ?? []).some(r => Date.parse(r.at) > Date.parse(last));
}

/** 오늘 만들어야 할 팔로업 초안 — 없으면 null */
export function dueFollow(inq: Inquiry, now = new Date()): FollowKind | null {
  if (inq.test || inq.status !== 'replied' || !inq.form.email) return null;
  const first = firstQuoteSent(inq);
  if (!first || customerAnswered(inq)) return null;
  const done = new Set(inq.followDone ?? []);
  const ex = expiryOf(inq, now);
  if (ex?.state === 'expired') return done.has('expired') ? null : 'expired';
  if (ex?.state === 'expiring' && !done.has('expiring')) return 'expiring';
  const last = inq.sent!.at(-1)!.at;
  const since = (now.getTime() - Date.parse(last)) / DAY;
  const sinceFirst = (now.getTime() - Date.parse(first)) / DAY;
  if (!done.has('nudge2') && done.has('nudge1') && sinceFirst >= NUDGE_DAYS.nudge2 && since >= 2) return 'nudge2';
  if (!done.has('nudge1') && !done.has('expiring') && sinceFirst >= NUDGE_DAYS.nudge1) return 'nudge1';
  return null;
}

/** 하루 넘게 손대지 않은 새 문의 */
export function isStaleNew(inq: Inquiry, now = new Date()): boolean {
  return !inq.test && inq.status === 'new' && now.getTime() - Date.parse(inq.ts) > STALE_NEW_HOURS * 3600_000;
}

/** 팔로업을 보내거나 건너뛰면 그 종류와, 앞 단계는 함께 끝난 것으로 */
export function markDone(done: FollowKind[] | undefined, kind: FollowKind): FollowKind[] {
  const order: FollowKind[] = ['nudge1', 'nudge2', 'expiring', 'expired'];
  const set = new Set(done ?? []);
  set.add(kind);
  if (kind === 'nudge2' || kind === 'expiring' || kind === 'expired') set.add('nudge1');
  if (kind === 'expiring' || kind === 'expired') set.add('nudge2');
  if (kind === 'expired') set.add('expiring');
  return order.filter(k => set.has(k));
}
