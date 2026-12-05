'use client';

// 문의서 브라우저 저장소 — localStorage에 두고 모든 화면이 구독한다 (lib/inquiry.ts의 순수 로직과 분리: 서버 번들에 React 훅이 섞이지 않게).

import { useSyncExternalStore } from 'react';
import { track } from './funnel';
import { applyOps, MAX_LINES, type InqLine, type LineData } from './inquiry';

const STORE_KEY = 'ors-inquiry-v1';
const EMPTY: InqLine[] = [];
let cache: InqLine[] | null = null;
const listeners = new Set<() => void>();

function valid(v: unknown): v is InqLine {
  if (!v || typeof v !== 'object') return false;
  const l = v as InqLine;
  return typeof l.id === 'string' && typeof l.label === 'string' && ['quote', 'question', 'check'].includes(l.status) && typeof l.on === 'boolean';
}

export function getSheet(): InqLine[] {
  if (typeof window === 'undefined') return EMPTY;
  if (cache) return cache;
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
    cache = Array.isArray(raw) ? raw.filter(valid).slice(0, MAX_LINES) : [];
  } catch {
    cache = [];
  }
  return cache;
}

export function setSheet(next: InqLine[]): void {
  if (next.length > getSheet().length) track('sheet_add'); // 깔때기: 줄이 늘었을 때만
  cache = next;
  try {
    if (next.length) localStorage.setItem(STORE_KEY, JSON.stringify(next));
    else localStorage.removeItem(STORE_KEY);
  } catch {
    // 저장 실패(사생활 보호 모드 등) — 이 탭에서만 유지
  }
  listeners.forEach(f => f());
}

function subscribe(fn: () => void): () => void {
  listeners.add(fn);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== STORE_KEY) return;
    cache = null;
    fn();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener('storage', onStorage);
  };
}

/** 문의서 구독 — 다른 탭에서 바꿔도 따라온다 */
export function useSheet(): InqLine[] {
  return useSyncExternalStore(subscribe, getSheet, () => EMPTY);
}

/** 규격 페이지 «문의에 추가» */
export function addToSheet(line: LineData): void {
  setSheet(applyOps(getSheet(), [{ op: 'add', line }]).sheet);
}
