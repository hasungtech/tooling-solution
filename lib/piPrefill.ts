// PI 자동 채우기 (서버 전용) — 고객 문의서 줄을 견적 칸(영문 품목 설명·수량)으로 옮긴다. (2026-11-29 대표 결정: «전부 자동으로»)
//
// · 설명: «O-ring AS568-214, FKM, ID 9.25 x CS 3.53 mm» — 치수는 카탈로그(표준)나 고객이 준 치수 그대로
// · 재질·수량이 비어 있으면 칸을 비우고 «고객에게 확인»으로 알린다 — 짐작해서 채우지 않는다
// · 단가는 담당자가 넣는다. 순중량은 PI 발행 때 lib/piWeight가 이 설명에서 다시 계산한다
// · 고객이 «질문만»으로 둔 줄(on=false)은 견적에서 뺀다

import type { TicketLine } from './inquiryServer';

export interface PrefillRow { desc: string; qty: number | null; todo: string[] }

const mm = (n: number) => String(Math.round(n * 100) / 100);

/** 오링이 아닌 부품 이름 (백업링·와셔·패킹·X링 등) — 오링 줄로 담거나 PI에 «O-ring»으로 적으면 안 된다 */
export const NOT_ORING = /back-?\s?up|anti-?extrusion|washer|gasket|packing|wiper|quad|x-?ring|백업|와셔|가스켓|패킹|挡圈|垫圈|垫片|密封垫|バックアップ|ワッシャー|ガスケット|Stützring|bague anti|anillo de respaldo|защитн/i;

export function lineDesc(l: Pick<TicketLine, 'label' | 'idmm' | 'wmm' | 'mat' | 'key' | 'status'>): string {
  // 백업링 등은 «O-ring»을 붙이지 않는다 — 영문 품명·사양은 담당자가 확인 (2026-11-29 리허설: «O-ring AS568-214 Stützring»)
  if (NOT_ORING.test(l.label)) return [`Accessory (not O-ring): ${l.label}`, l.mat ?? 'material TBC', 'spec TBC'].join(', ');
  const parts = [`O-ring ${l.label}`];
  parts.push(l.mat ?? 'material TBC');
  if (l.idmm && l.wmm) parts.push(`ID ${mm(l.idmm)} x CS ${mm(l.wmm)} mm`);
  if (!l.key || l.status === 'check') parts.push('non-standard size');
  return parts.join(', ');
}

export function prefillRows(lines: TicketLine[] | undefined): PrefillRow[] {
  return (lines ?? [])
    .filter(l => l.on && l.status !== 'question')
    .map(l => {
      const todo: string[] = [];
      if (!l.mat) todo.push('재질 미정 → 고객에게 확인');
      if (!l.qty) todo.push('수량 미정 → 고객에게 확인');
      if (NOT_ORING.test(l.label)) todo.push('오링 아닌 부품 → 영문 품명·사양 확인');
      else if (!l.key || l.status === 'check') todo.push('비표준 치수 → 엔지니어 확인');
      return { desc: lineDesc(l), qty: l.qty ?? null, todo };
    });
}
