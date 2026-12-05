// PI 자동 채우기 (서버 전용) — 고객 문의서 줄을 견적 칸(영문 품목 설명·수량)으로 옮긴다. (2026-11-29 대표 결정: «전부 자동으로»)
//
// · 설명: «O-ring AS568-214, FKM, ID 9.25 x CS 3.53 mm» — 치수는 카탈로그(표준)나 고객이 준 치수 그대로
// · 재질·수량이 비어 있으면 칸을 비우고 «고객에게 확인»으로 알린다 — 짐작해서 채우지 않는다
// · 단가는 담당자가 넣는다. 순중량은 PI 발행 때 lib/piWeight가 이 설명에서 다시 계산한다
// · 고객이 «질문만»으로 둔 줄(on=false)은 견적에서 뺀다

import type { TicketLine } from './inquiryServer';

export interface PrefillRow { desc: string; qty: number | null; todo: string[] }

const mm = (n: number) => String(Math.round(n * 100) / 100);

/** 카탈로그 공구가 아닌 품목 (홀더·콜릿·인서트·탭) — 공구 줄로 담지 않고 담당자가 영문 품명·사양을 확인한다 */
export const NOT_ORING = /holder|collet|chuck|insert|\btap\b|홀더|콜릿|척|인서트|탭|刀柄|夹头|ホルダ|コレット|チャック/i;

export function lineDesc(l: Pick<TicketLine, 'label' | 'idmm' | 'wmm' | 'mat' | 'key' | 'status'>): string {
  // 백업링 등은 «O-ring»을 붙이지 않는다 — 영문 품명·사양은 담당자가 확인 (2026-11-29 리허설: «O-ring AS568-214 Stützring»)
  if (NOT_ORING.test(l.label)) return [`Accessory: ${l.label}`, 'spec TBC'].join(', ');
  const kind = /^TSD/.test(l.label) ? 'Solid carbide drill' : /^TSE/.test(l.label) ? 'Solid carbide end mill' : /^TSR/.test(l.label) ? 'Solid carbide reamer' : 'Carbide tool';
  const parts = [`${kind} ${l.label}`];
  parts.push(l.mat ? `for ISO ${l.mat}` : 'workpiece TBC');
  if (l.idmm) parts.push(`D ${mm(l.idmm)}${l.wmm ? ` x L1 ${mm(l.wmm)}` : ''} mm`);
  if (!l.key || l.status === 'check') parts.push('custom tool'); 
  return parts.join(', ');
}

export function prefillRows(lines: TicketLine[] | undefined): PrefillRow[] {
  return (lines ?? [])
    .filter(l => l.on && l.status !== 'question')
    .map(l => {
      const todo: string[] = [];
      if (!l.mat) todo.push('피삭재 미정 → 고객에게 확인');
      if (!l.qty) todo.push('수량 미정 → 고객에게 확인');
      if (NOT_ORING.test(l.label)) todo.push('카탈로그 외 품목 → 영문 품명·사양 확인');
      else if (!l.key || l.status === 'check') todo.push('비표준 치수 → 엔지니어 확인');
      return { desc: lineDesc(l), qty: l.qty ?? null, todo };
    });
}
