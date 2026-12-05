'use client';

// /api/ask 클라이언트 어댑터.
// - 이미지는 전송 전 브라우저에서 자동 압축(리사이즈+JPEG 재인코딩)한다 —
//   서버리스(Vercel) 요청 본문 한도(4.5MB)를 넘으면 요청 자체가 413으로 실패하기 때문.
// - 결과는 2상태: ok(서버 응답 — AI 또는 서버의 규칙 기반 답변) / fail(용량·네트워크·서버 오류 → 정직한 오류 안내).
//   (2026-10-28: 규칙 기반 폴백을 서버로 옮겨 브라우저 번들에 규격표가 실리지 않는다)
// - 요청마다 작업증명 헤더(x-pow)를 붙인다 — 자동 스크립트 차단 (lib/powClient.ts).
// - 이전 AI 답변은 서버가 서명한 요약(turn+sig)으로만 이어 보낸다 — 대화 이력 위조 차단.

import type { SheetBrief } from './inquiry';
import type { Lang } from './i18n';
import { resetPow, takePow } from './powClient';
import { track } from './funnel';
import type { AttachedFile, Resp } from './specs';

/** UI가 들고 있는 첨부 — 원본 File 핸들 포함 */
export interface UIFile extends AttachedFile {
  file: File;
}

/** 이전 대화 턴 요약 — AI가 후속 질문을 맥락에서 해석하도록 전달 (assistant 턴은 서버 서명 sig 필수) */
export interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
  sig?: string;
}

export type AskOutcome =
  | { status: 'ok'; resp: Resp; pendingPhoto: boolean; turn?: string; sig?: string }
  | { status: 'fail' };

const IMG_MIME: Record<string, string> = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
};

const TIMEOUT_MS = 90_000;
const MAX_TEXT_CHARS = 200_000;
/** 파일 1개당 base64 상한 — Vercel 요청 한도(4.5MB) 아래로 유지 */
const MAX_B64_PER_FILE = 3_000_000;
/** 요청 전체 base64 합계 상한 */
const MAX_B64_TOTAL = 3_600_000;
/** 이미지 긴 변 상한(px) — 문서·부품 판독에 충분한 해상도 */
const IMG_MAX_EDGE = 2200;

function toBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let bin = '';
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    bin += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(bin);
}

async function decodeImage(file: File): Promise<ImageBitmap | HTMLImageElement | null> {
  try {
    // EXIF 회전 반영
    return await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions);
  } catch {
    try {
      const url = URL.createObjectURL(file);
      const img = new Image();
      await new Promise((res, rej) => {
        img.onload = res;
        img.onerror = rej;
        img.src = url;
      });
      URL.revokeObjectURL(url);
      return img;
    } catch {
      return null;
    }
  }
}

/** 이미지 자동 압축 — base64가 상한 이하가 될 때까지 품질/크기를 단계적으로 낮춘다 */
async function compressImage(file: File): Promise<{ data: string; media_type: string } | null> {
  // 이미 충분히 작으면 원본 그대로 (재인코딩 손실 없음)
  if (file.size <= 1_200_000) {
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    return { data: toBase64(await file.arrayBuffer()), media_type: IMG_MIME[ext] || 'image/jpeg' };
  }

  const img = await decodeImage(file);
  if (!img) return null;
  const w0 = 'width' in img ? img.width : 0;
  const h0 = 'height' in img ? img.height : 0;
  if (!w0 || !h0) return null;

  let scale = Math.min(1, IMG_MAX_EDGE / Math.max(w0, h0));
  for (const quality of [0.85, 0.72, 0.6, 0.5]) {
    const w = Math.max(1, Math.round(w0 * scale));
    const h = Math.max(1, Math.round(h0 * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img as CanvasImageSource, 0, 0, w, h);
    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    const b64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
    if (b64.length <= MAX_B64_PER_FILE) return { data: b64, media_type: 'image/jpeg' };
    scale *= 0.75; // 다음 단계: 더 작게 + 더 낮은 품질
  }
  return null;
}

interface FilePayload {
  name: string;
  type: 'image' | 'pdf' | 'text' | 'xlsx';
  media_type?: string;
  data_base64?: string;
  text?: string;
}

type BuildResult = { ok: true; payloads: FilePayload[] } | { ok: false; reason: 'toolarge' | 'unsupported' };

async function buildFilePayloads(files: UIFile[]): Promise<BuildResult> {
  // 2026-11-27: 큰 도면·읽을 수 없는 형식 때문에 질문 전체가 실패하지 않게 — AI가 못 읽는 파일은 «원본은 담당자에게 전달» 메모만 넘긴다.
  const out: FilePayload[] = [];
  let total = 0;
  const note = (name: string) =>
    out.push({ name, type: 'text', text: `[${name}] 파일이 커서(또는 형식상) AI가 내용을 직접 읽지 못했습니다. 원본은 견적 요청 때 담당자에게 그대로 전달됩니다.` });
  const tryPush = (p: FilePayload): boolean => {
    const len = p.data_base64?.length ?? p.text?.length ?? 0;
    if (total + len > MAX_B64_TOTAL) return false;
    total += len;
    out.push(p);
    return true;
  };

  for (const f of files) {
    const ext = (f.name.split('.').pop() || '').toLowerCase();
    try {
      if (f.kind === 'img') {
        const img = await compressImage(f.file);
        if (!img || !tryPush({ name: f.name, type: 'image', media_type: img.media_type, data_base64: img.data })) note(f.name);
      } else if (f.kind === 'pdf' || ext === 'xlsx') {
        if (f.file.size * 1.37 > MAX_B64_PER_FILE) { note(f.name); continue; }
        const b64 = toBase64(await f.file.arrayBuffer());
        if (b64.length > MAX_B64_PER_FILE || !tryPush({ name: f.name, type: f.kind === 'pdf' ? 'pdf' : 'xlsx', data_base64: b64 })) note(f.name);
      } else if (ext === 'csv' || f.kind === 'dxf') {
        if (!tryPush({ name: f.name, type: 'text', text: (await f.file.text()).slice(0, MAX_TEXT_CHARS) })) note(f.name);
      } else {
        note(f.name); // dwg 등 — AI가 읽지 못하는 형식
      }
    } catch {
      note(f.name);
    }
  }
  return { ok: true, payloads: out };
}

/** AI 견적 엔지니어 호출 — 결과를 ok/fail 2상태로 반환 */
/** 깔때기 기록을 붙인 callAsk (lib/funnel.ts) */
export async function callAsk(...a: Parameters<typeof callAskRaw>): ReturnType<typeof callAskRaw> {
  track('ask');
  const r = await callAskRaw(...a);
  track((r as { status?: string }).status === 'fail' ? 'ask_fail' : 'answer');
  return r;
}

async function callAskRaw(params: {
  lang: Lang;
  text: string;
  pendingPhoto: boolean;
  files: UIFile[];
  history?: ChatTurn[];
  /** 문의서 요약 — AI가 줄 번호로 고칠 수 있게 */
  sheet?: SheetBrief[];
}): Promise<AskOutcome> {
  let filePayloads: FilePayload[] = [];
  if (params.files.length) {
    let built: BuildResult;
    try {
      built = await buildFilePayloads(params.files);
    } catch {
      return { status: 'fail' };
    }
    if (!built.ok) return { status: 'fail' };
    filePayloads = built.payloads;
  }

  const body = JSON.stringify({
    lang: params.lang,
    text: params.text,
    pendingPhoto: params.pendingPhoto,
    files: filePayloads,
    history: params.history ?? [],
    sheet: params.sheet ?? [],
  });
  const send = async (): Promise<Response> => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const pow = await takePow();
      return await fetch('/api/ask', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...(pow ? { 'x-pow': pow } : {}) },
        body,
        signal: ctrl.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  };

  try {
    let res = await send();
    if (res.status === 403) {
      // 작업증명 만료·재사용 — 새로 풀어 한 번만 다시 보낸다
      resetPow();
      res = await send();
    }
    if (!res.ok) return { status: 'fail' }; // 413(용량 초과)·429(한도)·500 등
    const data = (await res.json()) as { resp?: Resp; pendingPhoto?: boolean; turn?: string; sig?: string };
    if (!data?.resp?.kind) return { status: 'fail' };
    return { status: 'ok', resp: data.resp, pendingPhoto: !!data.pendingPhoto, turn: data.turn, sig: data.sig };
  } catch {
    return { status: 'fail' };
  }
}
