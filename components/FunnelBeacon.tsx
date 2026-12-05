'use client';
// 방문 1회 기록 (탭 세션당 한 번, 쿠키·개인정보 없음) — lib/funnel.ts
import { useEffect } from 'react';
import { track } from '@/lib/funnel';

export default function FunnelBeacon() {
  useEffect(() => track('visit'), []);
  return null;
}
