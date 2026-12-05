'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { track } from '@/lib/funnel';
import { useLang } from './LangContext';
import { segs } from '@/lib/i18n';
import { MATERIALS, productName, specName, specStd, type Resp } from '@/lib/specs';
import type { TicketFormValues } from '@/lib/ticketApi';
import { INQ_T } from '@/lib/inquiryI18n';
import { isLang } from '@/lib/i18n';

const MONO = 'var(--font-mono)';

/**
 * 답변 근거 — 고객에게 «판단의 이유»를 보여준다.
 * 내부 수치(db_match·confidence)는 노출하지 않는다: 고객에게 "confidence 0.90"은
 * 신뢰가 아니라 "10%는 틀릴 수 있다"로 읽혀 오히려 불안을 만든다.
 */
function basisOf(resp: Resp, t: ReturnType<typeof useLang>['t']): string | null {
  switch (resp.kind) {
    case 'spec': return t.basisSpec;
    case 'multi': return t.basisMulti;
    case 'photo': return t.basisPhoto;
    case 'advice': return t.basisAdvice;
    case 'esc': return t.basisEsc;
    default: return null;
  }
}

export default function ResponseCard({
  resp,
  line,
  typed,
  typeDone,
  onChip,
  onEscSubmit,
  flat,
  escDone,
  sheetMode,
}: {
  resp: Resp;
  line: string | null;
  typed: string;
  typeDone: boolean;
  onChip: (text: string) => void;
  /** 에스컬레이션·견적 요청 폼 제출 — 둘 다 같은 티켓 경로로 담당자에게 간다. 실패 사유(없으면 null)를 돌려준다 */
  onEscSubmit: (values: TicketFormValues) => Promise<string | null>;
  /** 대화 스레드 안에서는 카드 외부 여백을 없앤다 */
  flat?: boolean;
  /** 폼 접수 완료 — 폼 대신 완료 표시 */
  escDone?: boolean;
  /** 문의서 모드 (2026-11-28) — 카드마다 견적 폼을 두지 않는다. 품목은 문의서 줄로, 접수는 문의서의 «보내기» 한 번 */
  sheetMode?: boolean;
}) {
  const { t } = useLang();
  const inq = INQ_T[isLang(t.lang) ? t.lang : 'en'];
  const basis = basisOf(resp, t);
  const typing = !typeDone && resp.kind !== 'notice';

  // 사진 문의에는 예시 칩을 두지 않는다 — 누르면 고객 부품과 무관한 규격이 확정되기 때문 (치수 예시는 안내 문장에)
  const chips = resp.kind === 'advice' ? resp.adv.ch : [];

  return (
    <div
      className="blueprint"
      style={{
        position: 'relative',
        margin: flat ? '10px 0' : '20px 0 46px',
        padding: 'clamp(16px, 4vw, 22px) clamp(14px, 4vw, 26px)',
        background: 'var(--color-bg)',
        boxShadow: 'var(--shadow-sm)',
        border: 'none',
        borderTop: '2px solid var(--color-text)',
        borderBottom: '1px solid var(--color-text)',
      }}
    >
      {/* pre-wrap — AI가 «결론 / 확인된 조건 / 다음 질문»을 줄로 나눠 쓰면 그대로 보여준다 */}
      {line && (
        <p style={{ margin: 0, fontSize: 16.5, lineHeight: 1.75, whiteSpace: 'pre-wrap' }}>
          {typing ? (
            <>
              {typed}
              <span
                className="os-anim"
                style={{
                  display: 'inline-block',
                  width: 8,
                  height: 17,
                  background: 'var(--color-accent)',
                  verticalAlign: -2,
                  marginLeft: 2,
                  animation: 'os-blink 1s steps(1) infinite',
                }}
              />
            </>
          ) : (
            segs(line).map((sg, i) => (
              <span key={i} style={sg.em ? { fontWeight: 700, color: 'var(--color-accent-700)' } : undefined}>
                {sg.tx}
              </span>
            ))
          )}
        </p>
      )}

      {basis && (
        <p
          style={{
            margin: '10px 0 0',
            fontSize: 11.5,
            color: 'color-mix(in srgb, var(--color-text) 65%, transparent)',
          }}
        >
          <span style={{ fontFamily: MONO, fontSize: 10, letterSpacing: '.08em', color: 'var(--color-accent-700)' }}>
            {t.basisLabel}
          </span>
          {' · '}
          {basis}
        </p>
      )}

      {resp.kind === 'spec' && !sheetMode && (
        <SpecBlock resp={resp} onChip={onChip} onSubmit={onEscSubmit} done={!!escDone} />
      )}

      {resp.kind === 'multi' && !sheetMode && (
        <MultiBlock resp={resp} onSubmit={onEscSubmit} done={!!escDone} />
      )}

      {resp.kind === 'photo' && (
        <p style={{ margin: '12px 0 0', fontSize: 16, lineHeight: 1.7 }}>{t.photoAsk}</p>
      )}

      {chips.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
          {chips.map(c => (
            <button
              key={c}
              type="button"
              className="btn btn-secondary"
              onClick={() => onChip(c)}
              style={{ fontSize: 13, padding: '7px 14px' }}
            >
              {c}
            </button>
          ))}
        </div>
      )}

      {resp.kind === 'esc' && sheetMode && (
        <p style={{ margin: '12px 0 0', fontSize: 13.5, fontWeight: 600, color: 'var(--color-accent-800)' }}>{inq.escHint}</p>
      )}

      {resp.kind === 'esc' && !sheetMode &&
        (escDone ? (
          <DoneLine />
        ) : (
          // 담당자용 초안은 한국어 — 한국어 화면에서만 보여준다
          <EscalationForm why={resp.why} draft={t.lang === 'ko' ? resp.draft : null} onSubmit={onEscSubmit} />
        ))}

      {resp.kind === 'ticket' && (
        <>
          <p style={{ margin: '10px 0 0', fontFamily: MONO, fontWeight: 700, fontSize: 24, color: 'var(--color-accent-700)' }}>
            {resp.no}
          </p>
          <p style={{ margin: '10px 0 0', fontSize: 13.5, color: 'color-mix(in srgb, var(--color-text) 65%, transparent)' }}>
            {/* 웹훅 미설정 등으로 실제 전달이 보장되지 않으면 대체 연락 안내(정직) */}
            {resp.delivered === false ? t.ticketDirect : t.ticketSla}
          </p>
          {sheetMode && (
            <div style={{ marginTop: 14, borderTop: '1px solid var(--color-divider)', paddingTop: 12 }}>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 700 }}>{inq.next}</p>
              <ol style={{ margin: '8px 0 0', paddingInlineStart: 20, fontSize: 14, lineHeight: 1.6 }}>
                <li>{inq.next1}</li>
                <li>{inq.next2}</li>
                <li>{inq.next3}</li>
              </ol>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function DoneLine() {
  const { t } = useLang();
  return (
    <p style={{ margin: '12px 0 0', fontSize: 13.5, fontWeight: 600, color: 'var(--color-accent-800)' }}>
      ✓ {t.ticketLine}
    </p>
  );
}

/**
 * 규격 확정 카드 — 형번·표준·치수·재질·수량만 보여준다. 가격·납기·재고는 없다.
 * 「견적 요청」을 누르면 연락처 폼이 열리고, 접수되면 담당자가 가격·납기를 회신한다.
 */
function SpecBlock({
  resp,
  onChip,
  onSubmit,
  done,
}: {
  resp: Extract<Resp, { kind: 'spec' }>;
  onChip: (text: string) => void;
  onSubmit: (values: TicketFormValues) => Promise<string | null>;
  done: boolean;
}) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const s = resp.s;
  const mat = resp.mat;
  const qty = resp.qty || 1;

  return (
    <div style={{ marginTop: 16, borderTop: '1px solid var(--color-divider)', paddingTop: 16 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
        <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 600, fontSize: 32, letterSpacing: '.02em' }}>
          {specName(s)}
        </span>
        <span className="tag tag-outline" style={{ fontFamily: MONO, letterSpacing: '.06em', whiteSpace: 'nowrap' }}>
          {specStd(s)}
        </span>
        <span
          style={{
            fontFamily: MONO,
            fontSize: 13.5,
            color: 'color-mix(in srgb, var(--color-text) 65%, transparent)',
            whiteSpace: 'nowrap',
          }}
        >
          {t.dimId} <b style={{ color: 'var(--color-text)', fontSize: 15 }}>{s.id}</b> × {t.dimW}{' '}
          <b style={{ color: 'var(--color-text)', fontSize: 15 }}>{s.w}</b> mm
        </span>
      </div>

      {/* 재질 8종 — 전부 자체 생산. 선택된 재질은 강조, 다른 재질을 누르면 그 재질로 다시 확인 */}
      <div style={{ margin: '14px 0 4px', fontSize: 11.5, color: 'color-mix(in srgb, var(--color-text) 65%, transparent)' }}>
        <span style={{ fontFamily: MONO, fontSize: 10, letterSpacing: '.08em', color: 'var(--color-accent-700)' }}>{t.matLabel}</span>
        {' · '}{t.matHint}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: '0 0 14px' }}>
        {MATERIALS.map(m => (
          <button
            key={m}
            type="button"
            onClick={() => onChip(`${specName(s)} ${m} ${qty}${t.pcs.trim()}`)}
            aria-pressed={m === mat}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              fontFamily: MONO,
              fontSize: 12.5,
              padding: '7px 12px',
              cursor: 'pointer',
              color: m === mat ? 'var(--color-text)' : 'color-mix(in srgb, var(--color-text) 65%, transparent)',
              border: '1px solid',
              ...(m === mat
                ? { borderColor: 'var(--color-accent)', background: 'var(--color-accent-100)', fontWeight: 700 }
                : { borderColor: 'var(--color-divider)', background: 'transparent' }),
            }}
          >
            {m === mat && <span style={{ width: 7, height: 7, background: 'var(--color-accent-700)', display: 'inline-block' }} />}
            {m}
          </button>
        ))}
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '10px 18px',
          alignItems: 'center',
          borderTop: '1px dashed var(--color-divider)',
          paddingTop: 14,
        }}
      >
        <span style={{ fontSize: 14, color: 'color-mix(in srgb, var(--color-text) 65%, transparent)' }}>
          {t.qty} <b style={{ color: 'var(--color-text)' }}>{qty.toLocaleString() + t.pcs}</b>
          {' · '}
          {t.matLabel} <b style={{ color: 'var(--color-text)' }}>{mat ?? '—'}</b>
        </span>
        {!done && !open && (
          <button type="button" className="btn btn-primary" onClick={() => setOpen(true)} style={{ whiteSpace: 'nowrap' }}>
            {t.quoteReq}
          </button>
        )}
        <span style={{ fontSize: 12.5, color: 'color-mix(in srgb, var(--color-text) 65%, transparent)' }}>{t.quoteNote}</span>
      </div>

      <div
        style={{
          marginTop: 14,
          fontSize: 13.5,
          fontWeight: 500,
          color: 'var(--color-accent-900)',
          background: 'var(--color-accent-100)',
          border: '1px solid var(--color-accent-300)',
          padding: '11px 13px',
        }}
      >
        {resp.src && <b style={{ display: 'block', marginBottom: 2 }}>{t.reconSrc(resp.src)}</b>}
        {t.recon(s.id, s.w)}
      </div>

      {done ? (
        <DoneLine />
      ) : (
        open && (
          <EscalationForm
            why={t.quoteWhy}
            draft={t.quoteDraft([`${productName(s, mat, '—')} · ${qty}${t.pcs}`])}
            onSubmit={onSubmit}
          />
        )
      )}
    </div>
  );
}

function MultiBlock({
  resp,
  onSubmit,
  done,
}: {
  resp: Extract<Resp, { kind: 'multi' }>;
  onSubmit: (values: TicketFormValues) => Promise<string | null>;
  done: boolean;
}) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="table-scroll" style={{ marginTop: 14 }}>
        <table className="table" style={{ minWidth: 360 }}>
          <thead>
            <tr>
              <th>{t.th1}</th>
              <th>{t.th2}</th>
              <th style={{ textAlign: 'right' }}>{t.th3}</th>
            </tr>
          </thead>
          <tbody>
            {resp.items.map(it => (
              <tr key={specName(it.s) + it.mat}>
                <td style={{ fontFamily: MONO, fontWeight: 700 }}>
                  {specName(it.s)}{' '}
                  <span style={{ fontWeight: 400, fontSize: 11.5, color: 'color-mix(in srgb, var(--color-text) 65%, transparent)' }}>{specStd(it.s)}</span>
                </td>
                <td>{it.mat ?? '—'}</td>
                <td style={{ textAlign: 'right', fontFamily: MONO }}>{it.qty != null ? it.qty.toLocaleString() : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px 18px', alignItems: 'center', marginTop: 14 }}>
        {!done && !open && (
          <button type="button" className="btn btn-primary" onClick={() => setOpen(true)} style={{ whiteSpace: 'nowrap' }}>
            {t.quoteReq}
          </button>
        )}
        <span style={{ fontSize: 12.5, color: 'color-mix(in srgb, var(--color-text) 65%, transparent)' }}>{t.quoteNote}</span>
      </div>
      {done ? (
        <DoneLine />
      ) : (
        open && (
          <EscalationForm
            why={t.quoteWhy}
            draft={t.quoteDraft(resp.items.map(it => `${productName(it.s, it.mat, '—')} · ${it.qty}${t.pcs}`))}
            onSubmit={onSubmit}
          />
        )
      )}
    </>
  );
}

/**
 * 연락처 폼 — 에스컬레이션과 견적 요청이 공유. 이름·이메일 필수, 회사·전화 선택, 회신 수단, 동의 2종(필수).
 * 스팸 방어: 사람에게 보이지 않는 함정 칸 + 폼을 연 뒤 걸린 시간(서버가 너무 빠른 제출을 거절).
 * 서버가 담당자 채널에 전달하지 못하면 폼을 그대로 두고 "다시 시도" 안내 — 가짜 접수번호를 보여주지 않는다.
 */
export function EscalationForm({
  why,
  draft,
  onSubmit,
  btnLabel,
}: {
  /** 접수 사유 — 문의서 접수에서는 생략 */
  why: string | null;
  btnLabel?: string;
  /** 담당자에게 전달될 요약 — 고객 언어일 때만 보여준다 (담당자용 한국어 초안은 숨김) */
  draft: string | null;
  onSubmit: (values: TicketFormValues) => Promise<string | null>;
}) {
  const { t } = useLang();
  const uid = useId();
  const id = (k: string) => `${uid}-${k}`;
  const [invalid, setInvalid] = useState<Record<string, boolean>>({});
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => track('form_view'), []);
  const openedAt = useRef(Date.now());
  const refs = {
    co: useRef<HTMLInputElement>(null),
    nm: useRef<HTMLInputElement>(null),
    em: useRef<HTMLInputElement>(null),
    ph: useRef<HTMLInputElement>(null),
    pr: useRef<HTMLSelectElement>(null),
    cu: useRef<HTMLInputElement>(null),
    cx: useRef<HTMLInputElement>(null),
    hp: useRef<HTMLInputElement>(null),
  };

  /** 고친 칸은 바로 오류 표시를 지운다 — 동의에 체크한 뒤에도 빨간 안내가 남아 있지 않게 */
  const clear = (k: string) =>
    setInvalid(v => {
      if (!v[k]) return v;
      const rest = { ...v };
      delete rest[k];
      return rest;
    });

  const submit = async () => {
    if (sending) return;
    const next: Record<string, boolean> = {};
    let firstBad: HTMLInputElement | null = null;
    const flag = (k: string, el: HTMLInputElement | null) => {
      next[k] = true;
      if (!firstBad && el) firstBad = el;
    };
    if (!refs.nm.current?.value.trim()) flag('nm', refs.nm.current);
    // 이메일은 형식까지 검증 — 오타 이메일이 리드로 저장돼 회신 실패하는 것을 막는다
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(refs.em.current?.value.trim() ?? '')) flag('em', refs.em.current);
    const phone = refs.ph.current?.value.trim() ?? '';
    if (phone && !/^[+\d][\d\s().-]{6,}$/.test(phone)) flag('ph', refs.ph.current);
    // 개인정보 수집·이용 + 국외 이전 — 둘 다 필수 동의
    if (!refs.cu.current?.checked) flag('cu', refs.cu.current);
    if (!refs.cx.current?.checked) flag('cx', refs.cx.current);
    setInvalid(next);
    if (firstBad) {
      (firstBad as HTMLInputElement).focus();
      return;
    }
    setSending(true);
    setFailed(false);
    const reason = await onSubmit({
      company: refs.co.current?.value.trim() ?? '',
      name: refs.nm.current?.value.trim() ?? '',
      email: refs.em.current?.value.trim() ?? '',
      phone,
      pref: refs.pr.current?.value ?? '',
      consentUse: true,
      consentTransfer: true,
      hp: refs.hp.current?.value ?? '',
      elapsed: Date.now() - openedAt.current,
    });
    setSending(false);
    if (reason) setFailed(true);
  };

  const style = (k: string): React.CSSProperties =>
    invalid[k] ? { borderColor: 'var(--color-accent-700)' } : {};
  const consentStyle = (k: string): React.CSSProperties => ({
    display: 'flex', alignItems: 'flex-start', gap: 8, marginTop: 10,
    fontSize: 13, lineHeight: 1.55, cursor: 'pointer',
    color: invalid[k] ? 'var(--color-accent-700)' : 'color-mix(in srgb, var(--color-text) 78%, transparent)',
  });
  const box: React.CSSProperties = { marginTop: 3, accentColor: 'var(--color-accent)', width: 16, height: 16, flex: 'none' };

  return (
    <>
      {why && (
        <p style={{ margin: '14px 0 0', fontSize: 13, fontWeight: 700, color: 'var(--color-accent-900)' }}>
          {t.why}: {why}
        </p>
      )}
      <div
        style={{
          position: 'relative',
          marginTop: 14,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,240px),1fr))',
          gap: 12,
        }}
      >
        <div className="field">
          <label htmlFor={id('co')}>
            {t.fCo} <span style={{ fontWeight: 400, color: 'color-mix(in srgb, var(--color-text) 65%, transparent)' }}>· {t.optional}</span>
          </label>
          <input id={id('co')} ref={refs.co} className="input" type="text" autoComplete="organization" placeholder={t.fCoPh} />
        </div>
        <div className="field">
          <label htmlFor={id('nm')}>
            {t.fNm} <b style={{ color: 'var(--color-accent-700)' }}>*</b>
          </label>
          <input id={id('nm')} ref={refs.nm} className="input" type="text" autoComplete="name" required aria-invalid={!!invalid.nm} style={style('nm')} onChange={() => clear('nm')} />
        </div>
        <div className="field">
          <label htmlFor={id('em')}>
            {t.fEm} <b style={{ color: 'var(--color-accent-700)' }}>*</b>
          </label>
          <input id={id('em')} ref={refs.em} className="input" type="email" autoComplete="email" required aria-invalid={!!invalid.em} placeholder={t.lang === 'ko' ? 'name@company.co.kr' : 'name@company.com'} style={style('em')} onChange={() => clear('em')} />
        </div>
        <div className="field">
          <label htmlFor={id('ph')}>
            {t.fPh} <span style={{ fontWeight: 400, color: 'color-mix(in srgb, var(--color-text) 65%, transparent)' }}>· {t.optional}</span>
          </label>
          <input id={id('ph')} ref={refs.ph} className="input" type="tel" autoComplete="tel" aria-invalid={!!invalid.ph} placeholder={t.lang === 'ko' ? '010-0000-0000' : '+1 212 555 0100'} style={style('ph')} onChange={() => clear('ph')} />
        </div>
        <div className="field" style={{ gridColumn: '1/-1' }}>
          <label htmlFor={id('pr')}>{t.fPr}</label>
          <select id={id('pr')} ref={refs.pr} className="input">
            <option>{t.fPrB}</option>
            <option>{t.fPrA}</option>
          </select>
        </div>
        {/* 함정 칸 — 화면·스크린리더·탭 이동에서 모두 숨김. 자동 입력 봇만 채운다 */}
        <div aria-hidden="true" style={{ position: 'absolute', left: -10000, top: 'auto', width: 1, height: 1, overflow: 'hidden' }}>
          <label>
            Website
            <input ref={refs.hp} type="text" name="website_url" tabIndex={-1} autoComplete="off" defaultValue="" />
          </label>
        </div>
        {draft && (
          <div
            style={{
              gridColumn: '1/-1',
              fontSize: 12.5,
              color: 'color-mix(in srgb, var(--color-text) 70%, transparent)',
              border: '1px dashed var(--color-divider)',
              padding: '11px 13px',
              whiteSpace: 'pre-wrap',
            }}
          >
            <b style={{ color: 'var(--color-text)' }}>{t.draftLabel}</b> —{' '}
            <span style={{ fontFamily: MONO, fontSize: 11.5 }}>{draft}</span>
          </div>
        )}
      </div>
      <label style={consentStyle('cu')}>
        <input ref={refs.cu} type="checkbox" aria-invalid={!!invalid.cu} style={box} onChange={e => e.target.checked && clear('cu')} />
        <span>{t.consentUse}</span>
      </label>
      <label style={consentStyle('cx')}>
        <input ref={refs.cx} type="checkbox" aria-invalid={!!invalid.cx} style={box} onChange={e => e.target.checked && clear('cx')} />
        <span>
          {t.consentXfer}{' '}
          <a href="/privacy" target="_blank" rel="noopener" style={{ color: 'var(--color-accent-700)' }}>
            {t.consentLink}
          </a>
        </span>
      </label>
      {(Object.keys(invalid).length > 0 || failed) && (
        <p role="alert" style={{ margin: '12px 0 0', fontSize: 13, fontWeight: 600, color: 'var(--color-accent-700)' }}>
          {failed ? t.eTicket : t.formErr}
        </p>
      )}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px 16px', alignItems: 'center', marginTop: 14 }}>
        <button type="button" className="btn btn-primary" onClick={submit} disabled={sending} aria-busy={sending} style={{ whiteSpace: 'nowrap' }}>
          {sending ? t.sending : btnLabel ?? t.escBtn}
        </button>
        <span style={{ fontSize: 13.5, color: 'color-mix(in srgb, var(--color-text) 65%, transparent)' }}>{t.sla}</span>
      </div>
    </>
  );
}
