'use client';

// 견적 요청 · 담당자 연결 접수 — 클라이언트 어댑터.
// 서버가 담당자 채널(시트·메일)에 전달하지 못하면 접수번호 없이 실패를 돌려준다 → 화면은 "다시 시도" 안내.
// (예전처럼 브라우저가 임시 접수번호를 지어내지 않는다 — 고객이 접수됐다고 믿고 기다리는 사고 방지)

import type { Lang } from './i18n';
import type { InqLine } from './inquiry';
import { resetPow, takePow } from './powClient';
import { track } from './funnel';
import { TICKET_MAX_FILES } from './uploads';

export interface TicketFormValues {
  company: string;
  name: string;
  email: string;
  phone: string;
  pref: string;
  /** 동의 — 수집·이용 / 국외 이전 (둘 다 필수) */
  consentUse: boolean;
  consentTransfer: boolean;
  /** 숨은 함정 칸 값 (사람은 비워 둔다) */
  hp: string;
  /** 폼이 열린 뒤 제출까지 걸린 시간(ms) */
  elapsed: number;
}

export interface TicketContext {
  query?: string;
  why?: string;
  draft?: string;
  /** 접수 직전까지의 대화 — 담당자가 용도·조건을 확인하도록 */
  thread?: { role: 'user' | 'assistant'; text: string }[];
}

export type TicketResult =
  | { ok: true; no: string; delivered: boolean }
  | { ok: false; reason: 'too_fast' | 'failed' };

async function post(body: string): Promise<Response> {
  const ctrl = new AbortController();
  // 서버 maxDuration(30초)과 맞춘다
  const timer = setTimeout(() => ctrl.abort(), 30_000);
  try {
    const pow = await takePow();
    return await fetch('/api/ticket', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(pow ? { 'x-pow': pow } : {}) },
      body,
      signal: ctrl.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

/** 첨부 합계 한도 (원본 바이트) — base64로 늘어나도 서버 요청 한도(4.5MB) 안에 들게 */
const ATTACH_MAX_TOTAL = 3_000_000;
const ATTACH_MAX_COUNT = 5;

function b64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

/** 대화 중 보낸 첨부를 담당자에게 — 한도를 넘는 파일은 이름만 보내 «고객에게 다시 요청»으로 표시된다 */
async function packFiles(files: File[]): Promise<{ attachments: { name: string; b64: string }[]; skipped: string[] }> {
  const attachments: { name: string; b64: string }[] = [];
  const skipped: string[] = [];
  let total = 0;
  for (const f of files) {
    if (attachments.length >= ATTACH_MAX_COUNT || total + f.size > ATTACH_MAX_TOTAL) { skipped.push(f.name); continue; }
    try {
      attachments.push({ name: f.name, b64: b64(await f.arrayBuffer()) });
      total += f.size;
    } catch {
      skipped.push(f.name);
    }
  }
  return { attachments, skipped };
}

/**
 * 첨부 원본을 저장소(Vercel Blob)에 직접 올린다 — 큰 도면도 사이트 서버 한도(4.5MB)와 상관없이 전달된다.
 * 저장소가 아직 연결되지 않았으면(503) null → 예전 방식(작은 파일만 base64로 함께 보냄)으로.
 */
async function uploadFiles(files: File[]): Promise<{ uploaded: { name: string; url: string; size: number }[]; failed: File[] } | null> {
  if (!files.length) return { uploaded: [], failed: [] };
  const ready = await fetch('/api/upload').then(r => r.json()).then((j: { ready?: boolean }) => !!j.ready).catch(() => false);
  if (!ready) return null;
  const { upload } = await import('@vercel/blob/client');
  const month = new Date().toISOString().slice(0, 7);
  const uploaded: { name: string; url: string; size: number }[] = [];
  const failed: File[] = [];
  for (const f of files.slice(0, TICKET_MAX_FILES)) {
    try {
      const safe = f.name.replace(/[^\w.\-]+/g, '_').slice(-100) || 'file';
      const r = await upload(`inquiries/${month}/${safe}`, f, {
        access: 'public',
        handleUploadUrl: '/api/upload',
        multipart: f.size > 8 * 1048576,
        // 막히면(네트워크·보안 정책) 끝없이 재시도하지 않고 포기 → 아래에서 예전 방식으로 보낸다 (초당 100KB 기준 + 30초)
        abortSignal: AbortSignal.timeout(30_000 + Math.ceil(f.size / 100_000) * 1000),
      });
      uploaded.push({ name: f.name, url: r.url, size: f.size });
    } catch {
      failed.push(f);
    }
  }
  return { uploaded, failed };
}

/** 깔때기 기록을 붙인 접수 (lib/funnel.ts) */
export async function submitTicket(...a: Parameters<typeof submitTicketRaw>): ReturnType<typeof submitTicketRaw> {
  track('submit');
  const r = await submitTicketRaw(...a);
  track(r.ok ? 'ticket_ok' : 'ticket_fail');
  return r;
}

async function submitTicketRaw(params: { lang: Lang; form: TicketFormValues; context: TicketContext; files?: File[]; lines?: InqLine[] }): Promise<TicketResult> {
  const { form } = params;
  const up = await uploadFiles(params.files ?? []).catch(() => null);
  // 저장소 미연결·실패분은 예전 방식으로 (합계 3MB까지 base64, 나머지는 이름만 «다시 요청» 표시)
  const packed = await packFiles(up ? up.failed : params.files ?? []);
  const body = JSON.stringify({
    lang: params.lang,
    form: { company: form.company, name: form.name, email: form.email, phone: form.phone, pref: form.pref },
    consent: { use: form.consentUse, transfer: form.consentTransfer },
    hp: form.hp,
    elapsed: form.elapsed,
    context: params.context,
    attachments: packed.attachments,
    attachments_skipped: packed.skipped,
    files_uploaded: up?.uploaded ?? [],
    // 문의서 — 서버가 카탈로그로 다시 확인해 ① 견적 ② 확인 ③ 질문만으로 메일에 나눈다
    lines: (params.lines ?? []).map(l => ({ key: l.key, label: l.label, idmm: l.idmm, wmm: l.wmm, mat: l.mat, qty: l.qty, status: l.status, on: l.on })),
  });
  try {
    let res = await post(body);
    if (res.status === 403) {
      // 작업증명 만료·재사용 — 새로 풀어 한 번만 다시 보낸다
      resetPow();
      res = await post(body);
    }
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      return { ok: false, reason: data.error === 'too_fast' ? 'too_fast' : 'failed' };
    }
    const data = (await res.json()) as { no?: string; delivered?: boolean };
    return data.no ? { ok: true, no: data.no, delivered: !!data.delivered } : { ok: false, reason: 'failed' };
  } catch {
    return { ok: false, reason: 'failed' };
  }
}
