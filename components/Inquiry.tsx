'use client';

// 문의서(견적 목록) 화면 — 줄 편집 · 대화 속 «이번 답변이 담은 줄» · 문의서 패널(보내기).
// 데이터는 lib/inquiry.ts (브라우저 저장소). 접수는 AskSection이 한 번에 보낸다.

import { useState, type CSSProperties } from 'react';
import { counts, editLine, type InqLine, type LineStatus, type Touched } from '@/lib/inquiry';
import { getSheet, setSheet, useSheet } from '@/lib/inquiryStore';
import { INQ_T, type InqDict } from '@/lib/inquiryI18n';
import { READY_T } from '@/lib/readyI18n';
import type { Lang } from '@/lib/i18n';
import { MATERIALS, type Material } from '@/lib/specs';
import type { TicketFormValues } from '@/lib/ticketApi';
import { EscalationForm } from './ResponseCard';
import { track } from '@/lib/funnel';

const MONO = 'var(--font-mono)';
const MUTED = 'color-mix(in srgb, var(--color-text) 62%, transparent)';

const ST_STYLE: Record<LineStatus, CSSProperties> = {
  quote: { background: '#e3f1e7', color: '#256040' },
  question: { background: '#e6edf7', color: '#2f5a8c' },
  check: { background: '#fdefd3', color: '#7f4c07' },
};

const patch = (id: string, p: Partial<Pick<InqLine, 'mat' | 'qty' | 'on'>>) => setSheet(editLine(getSheet(), id, p));
const drop = (id: string) => setSheet(getSheet().filter(l => l.id !== id));

const badge = (status: LineStatus, t: InqDict) => (
  <span style={{ ...ST_STYLE[status], fontSize: 11, fontWeight: 700, padding: '2px 7px', whiteSpace: 'nowrap' }}>{t.st[status]}</span>
);

const field: CSSProperties = {
  border: '1px solid var(--color-divider)',
  background: 'var(--color-bg)',
  color: 'var(--color-text)',
  fontSize: 13.5,
  padding: '5px 7px',
  height: 32,
  borderRadius: 0,
};

/** 문의서 한 줄 — 체크(견적 포함) · 이름·치수 · 재질 · 수량 · 상태 */
export function LineRow({ line, t, removable = true, od = 'OD' }: { line: InqLine; t: InqDict; removable?: boolean; od?: string }) {
  // 내경 × 두께 + 바깥지름(계산) — 고객이 실물 외경과 바로 견줄 수 있게
  const dims = line.idmm != null && line.wmm != null ? `${line.idmm} × ${line.wmm} mm · ${od} ${+(line.idmm + 2 * line.wmm).toFixed(2)}` : '';
  return (
    <div
      data-line={line.id}
      style={{
        display: 'grid',
        gridTemplateColumns: '22px minmax(0,1fr) auto',
        gap: '6px 10px',
        alignItems: 'center',
        padding: '9px 0',
        borderTop: '1px solid var(--color-divider)',
        background: line.on ? undefined : 'color-mix(in srgb, var(--color-surface) 50%, transparent)',
      }}
    >
      <input
        type="checkbox"
        checked={line.on}
        aria-label={`${t.include} — ${line.label}`}
        onChange={e => patch(line.id, { on: e.target.checked })}
        style={{ width: 17, height: 17, accentColor: 'var(--color-accent)', margin: 0 }}
      />
      <div style={{ minWidth: 0 }}>
        <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          <bdi>{line.label}</bdi>
        </div>
        {(dims || line.std) && (
          <div style={{ fontSize: 12, color: MUTED }} dir="ltr">
            {[dims, line.std].filter(Boolean).join(' · ')}
          </div>
        )}
      </div>
      {badge(line.status, t)}
      <div style={{ gridColumn: '2 / -1', display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <select
          value={line.mat ?? ''}
          aria-label={t.mat}
          onChange={e => patch(line.id, { mat: (e.target.value || null) as Material | null })}
          style={{ ...field, color: line.mat ? 'var(--color-text)' : '#8a5a12' }}
        >
          <option value="">{`${t.mat}: ${t.notSet}`}</option>
          {MATERIALS.map(m => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
        <input
          inputMode="numeric"
          aria-label={t.qty}
          value={line.qty ?? ''}
          placeholder={`${t.qty}: ${t.notSet}`}
          onChange={e => {
            const v = e.target.value.replace(/\D/g, '').slice(0, 8);
            patch(line.id, { qty: v ? Math.max(1, Number(v)) : null });
          }}
          style={{ ...field, width: 118, fontFamily: MONO }}
        />
        {removable && (
          <button
            type="button"
            onClick={() => drop(line.id)}
            aria-label={`${t.remove} — ${line.label}`}
            title={t.remove}
            style={{ marginInlineStart: 'auto', border: 'none', background: 'transparent', color: MUTED, cursor: 'pointer', fontSize: 18, lineHeight: 1, padding: '2px 6px' }}
          >
            ×
          </button>
        )}
      </div>
    </div>
  );
}

/** 대화 말풍선 아래 — 이번 답변이 담거나 고치거나 뺀 줄. 여기서 바로 체크·재질·수량을 고친다 */
export function TouchedList({ touched, lang, onView }: { touched: Touched[]; lang: Lang; onView?: () => void }) {
  const t = INQ_T[lang];
  const sheet = useSheet();
  if (!touched.length) return null;
  return (
    <div style={{ marginTop: 10, borderBottom: '1px solid var(--color-divider)' }}>
      {touched.map(tc => {
        const line = sheet.find(l => l.id === tc.id);
        // 보낸 뒤 비워진 줄은 다시 보여 주지 않는다 (AI가 뺀 줄만 «뺌» 표시)
        if (!line && tc.kind !== 'removed') return null;
        if (tc.kind === 'removed' || !line) {
          return (
            <div key={tc.id} style={{ padding: '8px 0', borderTop: '1px solid var(--color-divider)', fontSize: 13, color: MUTED }}>
              <s style={{ fontFamily: MONO }}>{tc.label}</s> · {t.removed}
            </div>
          );
        }
        return (
          <div key={tc.id}>
            <LineRow line={line} t={t} removable={false} od={READY_T[lang].od} />
            {!line.on && line.status === 'question' && (
              <div style={{ padding: '0 0 9px 32px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => patch(line.id, { on: true })} style={{ fontSize: 13, padding: '6px 12px' }}>
                  {t.addToQuote}
                </button>
              </div>
            )}
          </div>
        );
      })}
      {onView && touched.some(tc => sheet.some(l => l.id === tc.id)) && (
        <button
          type="button"
          onClick={onView}
          style={{ border: 'none', background: 'transparent', padding: '8px 0', fontSize: 13.5, fontWeight: 600, color: 'var(--color-accent-700)', cursor: 'pointer' }}
        >
          {t.view}
        </button>
      )}
    </div>
  );
}

/** 문의서 패널 — 웹은 오른쪽, 휴대폰은 «문의서» 탭. 연락처는 «보내기»를 누를 때 한 번 */
export function InquiryPanel({
  lang,
  canSendEmpty,
  onSubmit,
  onFill,
}: {
  lang: Lang;
  /** «빠진 정보 AI에게 채우기» — 대화창에 메시지를 보낸다 */
  onFill?: (message: string) => void;
  /** 줄이 없어도 대화가 있으면 엔지니어에게 질문을 보낼 수 있다 */
  canSendEmpty: boolean;
  onSubmit: (values: TicketFormValues) => Promise<string | null>;
}) {
  const t = INQ_T[lang];
  const sheet = useSheet();
  const c = counts(sheet);
  const [open, setOpen] = useState(false);
  const canSend = sheet.length > 0 || canSendEmpty;
  const arrow = lang === 'ar' ? '←' : '→';
  const r = READY_T[lang];
  // 견적 준비 — 견적에 들어가는 줄(체크 · 질문만 제외)마다 빠진 치수·재질·수량
  const quoteLines = sheet.filter(l => l.on && l.status !== 'question');
  const missing = quoteLines
    .map(l => ({ l, n: sheet.indexOf(l) + 1, m: [l.idmm == null || l.wmm == null || l.status === 'check' ? r.dims : '', l.mat ? '' : r.mat, l.qty == null ? r.qty : ''].filter(Boolean) }))
    .filter(x => x.m.length);
  const ready = quoteLines.length - missing.length;

  return (
    <div>
      <h2 style={{ margin: 0, fontFamily: 'var(--font-heading)', fontWeight: 600, fontSize: 24, lineHeight: 1.2 }}>
        {t.title} <span style={{ color: MUTED, fontWeight: 500 }}>· {sheet.length}</span>
      </h2>
      {quoteLines.length > 0 && (
        <div style={{ margin: '10px 0 12px', padding: '10px 12px', border: '1px solid var(--color-divider)', background: 'var(--color-surface)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'baseline', flexWrap: 'wrap' }}>
            <b style={{ fontSize: 14 }}>{r.title}</b>
            <span style={{ fontSize: 12.5, color: MUTED }}>{r.progress(ready, quoteLines.length)}</span>
          </div>
          <div style={{ height: 6, background: 'var(--color-divider)', margin: '8px 0', overflow: 'hidden' }} aria-hidden="true">
            <div style={{ height: '100%', width: `${Math.round((ready / quoteLines.length) * 100)}%`, background: '#2f7d4f', transition: 'width .3s' }} />
          </div>
          {missing.length ? (
            <>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {missing.map(x => (
                  <span key={x.l.id} style={{ fontSize: 12.5, padding: '2px 8px', background: '#fdefd3', color: '#7f4c07' }}>
                    {x.n}. <bdi>{x.l.label}</bdi> — {x.m.join(' · ')}
                  </span>
                ))}
              </div>
              {onFill && (
                <button type="button" className="btn btn-secondary" onClick={() => onFill(r.fill)} style={{ marginTop: 10, fontSize: 13.5, padding: '7px 12px' }}>
                  {r.fillBtn} {arrow}
                </button>
              )}
            </>
          ) : (
            <div style={{ fontSize: 13, color: '#256040' }}>{r.none}</div>
          )}
        </div>
      )}
      {sheet.length > 0 ? (
        <>
          <p style={{ margin: '4px 0 8px', fontSize: 12.5, color: MUTED, lineHeight: 1.5 }}>{t.hint}</p>
          <div style={{ borderBottom: '1px solid var(--color-divider)' }}>
            {sheet.map(l => (
              <LineRow key={l.id} line={l} t={t} od={r.od} />
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center', margin: '8px 0 0', fontSize: 13 }}>
            <b>{t.summary(c.quote, c.check, c.question)}</b>
            <button
              type="button"
              onClick={() => setSheet([])}
              style={{ border: 'none', background: 'transparent', color: MUTED, cursor: 'pointer', fontSize: 12.5, textDecoration: 'underline' }}
            >
              {t.clear}
            </button>
          </div>
        </>
      ) : (
        <p style={{ margin: '8px 0 0', fontSize: 14, color: MUTED, lineHeight: 1.6 }}>{t.empty}</p>
      )}

      {canSend && (
        <div style={{ marginTop: 16, borderTop: '2px solid var(--color-text)', paddingTop: 12 }}>
          {!open ? (
            <button type="button" className="btn btn-primary" onClick={() => { track('send_open'); setOpen(true); }} style={{ width: '100%', justifyContent: 'center' }}>
              {t.sendTitle(c.on)} {arrow}
            </button>
          ) : (
            <EscalationForm why={null} draft={null} onSubmit={v => onSubmit(v).then(e => { if (!e) setOpen(false); return e; })} btnLabel={`${t.sendTitle(c.on)} ${arrow}`} />
          )}
        </div>
      )}
    </div>
  );
}
