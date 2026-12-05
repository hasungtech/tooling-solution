'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { preload } from 'react-dom';
import { heroFont } from '@/lib/heroFont';
import { pathFor } from '@/app/site';
import { detectLang } from '@/lib/detectLang';
import { useLang } from './LangContext';
import { useMotion } from './MotionContext';
import MotionToggle from './MotionToggle';
import StepBar from './StepBar';
import ResponseCard from './ResponseCard';
import TrustLine from './TrustLine';
import { plain, T, type Lang } from '@/lib/i18n';
import { callAsk, type ChatTurn, type UIFile } from '@/lib/askApi';
import { prefetchPow } from '@/lib/powClient';
import { submitTicket, type TicketFormValues } from '@/lib/ticketApi';
import { kindOf, MAX_FILES, MAX_TEXT, productName, SIZE_LIMIT, specName, type Resp } from '@/lib/specs';
import { applyOps, brief, type Touched } from '@/lib/inquiry';
import { getSheet, setSheet, useSheet } from '@/lib/inquiryStore';
import { INQ_T } from '@/lib/inquiryI18n';
import { InquiryPanel, TouchedList } from './Inquiry';

/** 넓은 화면(웹) 여부 — 웹은 대화 옆에 문의서, 휴대폰은 탭 */
const WIDE = '(min-width: 1024px)';
function useWide(): boolean {
  return useSyncExternalStore(
    fn => {
      const m = window.matchMedia(WIDE);
      m.addEventListener('change', fn);
      return () => m.removeEventListener('change', fn);
    },
    () => window.matchMedia(WIDE).matches,
    () => false
  );
}

const MONO = 'var(--font-mono)';
const ACCEPT = '.pdf,.dxf,.dwg,.jpg,.jpeg,.png,.webp,.xlsx,.csv';

// ───────────────────────── 대화 스레드 모델 ─────────────────────────

interface UserMsg {
  id: number;
  role: 'user';
  text: string;
  files: string[];
}

interface BotMsg {
  id: number;
  role: 'assistant';
  resp: Resp;
  /** 에스컬레이션·견적 요청 폼 접수 완료 여부 (중복 접수 방지) */
  escDone?: boolean;
  /** 서버가 서명한 대화 요약 — 다음 질문에 맥락으로 이어 보낸다 (AI 답변만) */
  turn?: string;
  sig?: string;
  /** 이 답변이 문의서에 담거나 고친 줄 */
  touched?: Touched[];
}

type ThreadItem = UserMsg | BotMsg;

/** 새로고침해도 대화가 사라지지 않게 — 탭 단위 저장(sessionStorage). 파일 원본은 저장하지 않는다 */
const STORE_KEY = 'ors-thread-v1';

/**
 * 히어로(랜딩) → 첫 전송 시 클로드형 대화 화면으로 전환.
 * 대화는 스레드로 쌓이고, AI(/api/ask)에는 이전 턴 요약이 함께 전달돼 후속 질문이 이어진다.
 */
/** 접수 뒤에는 새로 묻기 전까지 빈 문의를 다시 보내지 않는다 (2026-11-29 리허설: 접수 완료 뒤에도 «문의 보내기»가 남아 빈 문의가 한 번 더 갈 수 있었다) */
function canAskAfterTicket(thread: { role: string; resp?: { kind: string } }[]): boolean {
  let lastUser = -1, lastTicket = -1;
  thread.forEach((m, i) => { if (m.role === 'user') lastUser = i; else if (m.resp?.kind === 'ticket') lastTicket = i; });
  return lastUser > lastTicket;
}

export default function AskSection() {
  const { t, lang } = useLang();
  const { reduced } = useMotion();

  const [text, setText] = useState('');
  const [files, setFiles] = useState<UIFile[]>([]);
  // 이번 대화에서 보낸 첨부 원본 — 견적 요청 때 담당자 메일에 함께 붙인다 (새로고침하면 사라진다)
  const sentFiles = useRef<File[]>([]);
  const [dragOn, setDragOn] = useState(false);
  const [thread, setThread] = useState<ThreadItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [stepPhase, setStepPhase] = useState(0);
  const [anim, setAnim] = useState<{ id: number; typed: string; done: boolean }>({ id: -1, typed: '', done: true });
  // 문의서(견적 목록) — 2026-11-28: 대화 옆(웹)·탭(휴대폰). 카드마다 견적 폼을 두지 않고 문의서에서 한 번에 보낸다
  const sheet = useSheet();
  const wide = useWide();
  const [tab, setTab] = useState<'chat' | 'inq'>('chat');
  const inq = INQ_T[lang];

  // 대화 화면을 정확히 한 화면에 맞추기 위한 sticky 헤더 실측 높이 (모바일 2줄 접힘 대응)
  const [headerH, setHeaderH] = useState(57);
  useEffect(() => {
    const el = document.querySelector('header');
    if (!el) return;
    const measure = () => setHeaderH(el.offsetHeight);
    measure();
    // ResizeObserver로 헤더 요소를 직접 관찰 — 언어 전환/폰트 로드로 줄 수가
    // 바뀌어 헤더 높이가 변할 때도(2줄↔1줄) 채팅 높이 계산이 어긋나지 않게.
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  const idSeq = useRef(0);
  const pendingPhoto = useRef(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);
  const prevThreadLen = useRef(0);
  /** 고객이 위로 올려 읽는 중이면 false — 답이 써지는 동안 끌어내리지 않는다 */
  const stick = useRef(true);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const restored = useRef(false);
  /** 복원된 대화의 마지막 id — 새로고침 후 마지막 답변을 다시 타이핑하지 않게 */
  const restoredMax = useRef(-1);
  const router = useRouter();
  /** 고객이 쓴 글의 언어가 화면 언어와 다르면, 답을 다 보여 준 뒤 그 언어 사이트로 옮긴다 */
  const switchTo = useRef<Lang | null>(null);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // 대화 복원 (같은 탭에서 새로고침·언어 변경) — 언어를 바꿔도 이어진다 (2026-11-29)
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as { lang: string; thread: ThreadItem[]; pendingPhoto?: boolean };
        if (Array.isArray(saved.thread) && saved.thread.length) {
          idSeq.current = Math.max(...saved.thread.map(m => m.id));
          restoredMax.current = idSeq.current;
          pendingPhoto.current = !!saved.pendingPhoto;
          setThread(saved.thread);
          setAnim({ id: -1, typed: '', done: true });
        }
      }
    } catch {
      // 저장소 접근 불가(사생활 보호 모드 등) — 복원 없이 시작
    }
    restored.current = true;
    // 규격 페이지의 「견적 요청」 버튼(/?q=AS568-214%20) — 입력창에 규격을 미리 채운다 (전송은 고객이 직접)
    try {
      const q = new URLSearchParams(window.location.search).get('q');
      if (q) {
        setText(q.slice(0, 200));
        history.replaceState(null, '', window.location.pathname + window.location.hash);
      }
    } catch {
      // 주소 해석 실패 — 무시
    }
    // 사람이 입력을 시작하기 전에 작업증명을 미리 풀어 둔다 (전송 때 기다리지 않게).
    // 첫 화면을 그리는 중에는 풀지 않고, 방문자가 처음 움직일 때(마우스·스크롤·터치·키) 푼다 — 입력창 포커스 때도 푼다.
    const evs = ['pointermove', 'pointerdown', 'scroll', 'touchstart', 'keydown'] as const;
    const kick = () => {
      evs.forEach(ev => window.removeEventListener(ev, kick));
      setTimeout(prefetchPow, 300);
    };
    evs.forEach(ev => window.addEventListener(ev, kick, { passive: true, once: true }));
    return () => evs.forEach(ev => window.removeEventListener(ev, kick));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!restored.current) return;
    try {
      if (thread.length) sessionStorage.setItem(STORE_KEY, JSON.stringify({ lang, thread: thread.slice(-40), pendingPhoto: pendingPhoto.current }));
      else sessionStorage.removeItem(STORE_KEY);
    } catch {
      // 저장 실패는 무시
    }
  }, [thread, lang]);

  const chatMode = thread.length > 0 || sheet.length > 0;

  /** 대화창 맨 위를 헤더 바로 아래에 — scrollIntoView는 RTL에서 overflow:hidden 영역을 가로로 밀어 쓰지 않는다 */
  const alignAsk = () => {
    const el = document.getElementById('ask');
    if (!el) return;
    el.scrollLeft = 0;
    window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - (document.querySelector('header')?.offsetHeight ?? 0)) });
  };

  // 규격 페이지 «확인하고 보내기»(#ask)로 들어오면 — 헤더 높이를 잰 뒤 탭·문의서 머리가 헤더에 가리지 않게 다시 맞춘다
  const aligned = useRef(false);
  useEffect(() => {
    if (aligned.current || !chatMode || window.location.hash !== '#ask') return;
    aligned.current = true;
    requestAnimationFrame(alignAsk);
  }, [chatMode, headerH]);
  // 대화 중에는 머리에 작은 로고를 다시 보인다 — 첫 화면에선 로고가 제목 안에 있다 (SiteHeader minimal · globals.css)
  useEffect(() => {
    const root = document.documentElement;
    if (chatMode) root.dataset.chat = '1'; else delete root.dataset.chat;
    return () => { delete root.dataset.chat; };
  }, [chatMode]);
  const lastBot = [...thread].reverse().find((m): m is BotMsg => m.role === 'assistant');
  const lastBotId = lastBot?.id ?? -1;

  // ───────────────────────── 응답 라인 ─────────────────────────

  const lineFor = useCallback(
    (r: Resp): string | null => {
      if (r.line) return r.line; // AI가 직접 작성한 문장 우선
      switch (r.kind) {
        case 'spec': return t.specLine(specName(r.s), r.src);
        case 'multi': return t.multiLine(r.items.length);
        case 'photo': return t.photoLine;
        case 'advice': return r.adv.tx;
        case 'esc': return t.escLine;
        case 'ticket': return t.ticketLine;
        case 'notice': return r.msg;
      }
    },
    [t]
  );

  // 최신 AI 메시지에만 타이핑 커서 애니메이션
  useEffect(() => {
    if (!lastBot) return;
    const r = lastBot.resp;
    if (reduced || r.kind === 'notice' || r.kind === 'ticket' || lastBot.id <= restoredMax.current) {
      setAnim({ id: lastBot.id, typed: '', done: true });
      return;
    }
    const full = plain(lineFor(r) || '');
    setAnim({ id: lastBot.id, typed: '', done: false });
    const t0 = performance.now();
    const iv = setInterval(() => {
      const i = Math.ceil((performance.now() - t0) / 14) * 2;
      if (i >= full.length) {
        clearInterval(iv);
        setAnim({ id: lastBot.id, typed: full, done: true });
      } else {
        setAnim({ id: lastBot.id, typed: full.slice(0, i), done: false });
      }
    }, 28);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastBotId, reduced]);

  // 답변 타이핑이 끝나면 고객 언어 사이트로 — 대화는 sessionStorage, 문의서는 localStorage로 이어진다
  useEffect(() => {
    const to = switchTo.current;
    if (!to || busy || !anim.done) return;
    switchTo.current = null;
    try {
      sessionStorage.setItem(STORE_KEY, JSON.stringify({ lang: to, thread: thread.slice(-40), pendingPhoto: pendingPhoto.current }));
    } catch { /* 저장 실패 — 그래도 옮긴다 */ }
    router.push(pathFor(to) + '#ask');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busy, anim.done, thread.length]);

  // 새 메시지·타이핑 진행 시 스레드 하단으로 자동 스크롤 (위로 읽고 있으면 방해하지 않음)
  useEffect(() => {
    const el = messagesRef.current;
    if (!el) return;
    const last = thread[thread.length - 1];
    // 고객이 직접 보낸 메시지는 항상 맨 아래로 — 그 밖에는 맨 아래를 보고 있을 때만 따라간다
    if (thread.length !== prevThreadLen.current && last?.role === 'user') stick.current = true;
    if (stick.current) el.scrollTop = el.scrollHeight;
    prevThreadLen.current = thread.length;
  });

  // ───────────────────────── 스레드 조작 ─────────────────────────

  const appendAssistant = (resp: Resp, turn?: string, sig?: string, touched?: Touched[]) => {
    setThread(prev => [...prev, { id: ++idSeq.current, role: 'assistant', resp, turn, sig, ...(touched?.length ? { touched } : {}) }]);
  };

  const notice = (msg: string) => appendAssistant({ kind: 'notice', msg });

  /** AI에 전달할 이전 대화 요약 (후속 질문 맥락) — AI 답변은 서버가 서명한 요약만 보낸다 */
  const buildHistory = (): ChatTurn[] =>
    thread.slice(-12).flatMap((m): ChatTurn[] =>
      m.role === 'user'
        ? [{ role: 'user', text: m.text.slice(0, 600) }]
        : m.turn && m.sig
          ? [{ role: 'assistant', text: m.turn, sig: m.sig }]
          : []
    );

  // ───────────────────────── 파일 ─────────────────────────

  const addFiles = (list: FileList | File[]) => {
    let error: string | null = null;
    const accepted: UIFile[] = [];

    Array.from(list).forEach(f => {
      const k = kindOf(f.name);
      if (k === 'dwg') return void (error = t.eDwg);
      if (!k) return void (error = t.eBad);
      const ext = (f.name.split('.').pop() || '').toLowerCase();
      const limit = SIZE_LIMIT[ext] || 20;
      if (f.size > limit * 1048576) return void (error = t.eSize(f.name, limit + 'MB'));
      if (files.length + accepted.length >= MAX_FILES) return void (error = t.eMax);
      accepted.push({ name: f.name, size: f.size, kind: k, file: f });
    });

    if (accepted.length) setFiles(prev => prev.concat(accepted));
    if (error) notice(error);
  };

  // ───────────────────────── 전송 ─────────────────────────

  const doSend = (override?: string) => {
    if (busy) return;
    const raw = (override ?? text).trim();
    if (!raw && !files.length) return;
    // 직접 언어를 고른 뒤라면 자동으로 바꾸지 않는다 (SiteHeader가 표시)
    let manual = false;
    try { manual = sessionStorage.getItem('ors-lang-manual') === '1'; } catch { /* 무시 */ }
    const want = !override && !manual ? detectLang(raw, lang) : null;
    switchTo.current = want && want !== lang ? want : null;

    const sendFiles = files;
    for (const f of sendFiles) {
      if (!sentFiles.current.some(x => x.name === f.file.name && x.size === f.file.size)) sentFiles.current.push(f.file);
    }
    const history = buildHistory();
    // 요청 때의 문의서 순서 — AI가 «2번 줄»처럼 고치면 이 순서로 찾는다
    const snap = getSheet();
    const sentIds = snap.map(l => l.id);

    setThread(prev => [
      ...prev,
      { id: ++idSeq.current, role: 'user', text: raw || sendFiles.map(x => x.name).join(', '), files: sendFiles.map(x => x.name) },
    ]);
    setBusy(true);
    setStepPhase(1);
    setFiles([]);
    setText('');

    if (!reduced) {
      timers.current.push(setTimeout(() => setStepPhase(2), 200));
      timers.current.push(setTimeout(() => setStepPhase(3), 450));
    }
    // 로딩 애니메이션 최소 노출 시간 — 빠른 응답이 이 값에 붙들리지 않게 짧게(0.6초)
    const minDelay = new Promise<void>(resolve => {
      timers.current.push(setTimeout(resolve, reduced ? 0 : 600));
    });

    const apiCall = callAsk({ lang, text: raw, pendingPhoto: pendingPhoto.current, files: sendFiles, history, sheet: snap.map(brief) });

    void Promise.all([apiCall, minDelay]).then(([api]) => {
      setStepPhase(4);
      setBusy(false);
      if (api.status === 'ok') {
        // AI 답변이든 서버의 규칙 기반 답변이든 서버가 판단한 결과다 (AI 미연결 시 서버가 규칙으로 답한다)
        pendingPhoto.current = api.pendingPhoto;
        let touched: Touched[] = [];
        if (api.resp.lines?.length) {
          const out = applyOps(getSheet(), api.resp.lines, sentIds);
          setSheet(out.sheet);
          touched = out.touched;
        }
        appendAssistant(api.resp, api.turn, api.sig, touched);
      } else {
        // 전송 실패(네트워크·용량·한도) — 가짜 분석 대신 정직하게 안내
        appendAssistant({ kind: 'notice', msg: t.eSend });
      }
    });
  };

  const onChip = (label: string) => doSend(label);

  // ───────────────────────── 티켓 접수 (에스컬레이션 · 견적 요청 공용) ─────────────────────────
  // 가격·납기는 사이트가 계산하지 않는다. 규격·재질·수량을 초안으로 담아 담당자에게 보내고,
  // 담당자가 고객 언어로 직접 회신한다.

  /** 대화 전체를 담당자에게 — 용도·매체·온도처럼 견적에 필요한 정보가 앞 대화에 있다 (2026-11-03) */
  const convoForTicket = () => {
    const k = T.ko;
    return thread
      .filter(m => m.role === 'user' || (m.role === 'assistant' && m.resp.kind !== 'ticket'))
      .slice(-30)
      .map(m => {
        if (m.role === 'user') {
          const files = m.files.length ? ` [첨부: ${m.files.join(', ')}]` : '';
          return { role: 'user' as const, text: (m.text + files).slice(0, 800) };
        }
        const r2 = m.resp;
        const item =
          r2.kind === 'spec' ? ` [카드: ${productName(r2.s, r2.mat)} · ${r2.qty || 1}${k.pcs}]`
            : r2.kind === 'multi' ? ` [카드: ${r2.items.map(it => `${productName(it.s, it.mat)} · ${it.qty ?? '-'}${k.pcs}`).join(' / ')}]`
              : '';
        return { role: 'assistant' as const, text: (plain(lineFor(r2) || '') + item).slice(0, 800) };
      });
  };

  /** 문의서 접수 — 줄 전체 + 고객이 쓴 글 전체 + AI의 담당자용 초안(한국어) + 대화 원문 + 첨부를 한 번에 */
  const sheetSubmit = (form: TicketFormValues) => {
    const k = T.ko;
    const lines = getSheet();
    const query = thread
      .filter((m): m is UserMsg => m.role === 'user')
      .map(m => m.text)
      .join('\n')
      .slice(-2000);
    const escs = thread.filter((m): m is BotMsg => m.role === 'assistant' && m.resp.kind === 'esc');
    const draft = escs.map(m => (m.resp.kind === 'esc' ? m.resp.draft : '')).filter(Boolean).join('\n').slice(0, 2000);
    const why = lines.length ? k.quoteWhy : escs.length && escs[escs.length - 1].resp.kind === 'esc' ? (escs[escs.length - 1].resp as { why: string }).why : k.quoteWhy;
    return submitTicket({ lang, form, context: { query, why, draft, thread: convoForTicket() }, files: sentFiles.current, lines }).then(result => {
      if (!result.ok) return result.reason;
      setThread(prev => [...prev, { id: ++idSeq.current, role: 'assistant', resp: { kind: 'ticket', no: result.no, delivered: result.delivered } }]);
      setSheet([]);
      sentFiles.current = [];
      setTab('chat');
      return null;
    });
  };

  const escSubmit = (msgId: number, form: TicketFormValues) => {
    const msg = thread.find((m): m is BotMsg => m.role === 'assistant' && m.id === msgId);
    const lastUser = [...thread].reverse().find((m): m is UserMsg => m.role === 'user');
    const query = lastUser?.text ?? '';
    const r = msg?.resp;
    // 티켓에 싣는 사유·초안은 담당자(한국 공장)용 — 화면에는 고객 언어(t)로 보여 주되, 전송은 한국어(T.ko)로 한다.
    // (태국어·아랍어 초안이 담당자에게 그대로 가던 문제 — 2026-10-28 5관점 점검)
    const k = T.ko;
    const context =
      r?.kind === 'esc'
        ? { query, why: r.why, draft: r.draft }
        : r?.kind === 'spec'
          ? { query, why: k.quoteWhy, draft: k.quoteDraft([`${productName(r.s, r.mat)} · ${r.qty || 1}${k.pcs}`]) }
          : r?.kind === 'multi'
            ? { query, why: k.quoteWhy, draft: k.quoteDraft(r.items.map(it => `${productName(it.s, it.mat)} · ${it.qty}${k.pcs}`)) }
            : { query };

    // 대화 전체를 담당자에게 넘긴다 — 용도·매체·온도·추천 재질처럼 견적에 필요한 정보가 앞 대화에 있기 때문 (2026-11-03)
    const convo = thread
      .filter(m => m.role === 'user' || (m.role === 'assistant' && m.resp.kind !== 'ticket'))
      .slice(-30)
      .map(m => {
        if (m.role === 'user') {
          const files = m.files.length ? ` [첨부: ${m.files.join(', ')}]` : '';
          return { role: 'user' as const, text: (m.text + files).slice(0, 800) };
        }
        const r2 = m.resp;
        const item =
          r2.kind === 'spec' ? ` [카드: ${productName(r2.s, r2.mat)} · ${r2.qty || 1}${k.pcs}]`
            : r2.kind === 'multi' ? ` [카드: ${r2.items.map(it => `${productName(it.s, it.mat)} · ${it.qty}${k.pcs}`).join(' / ')}]`
              : '';
        return { role: 'assistant' as const, text: (plain(lineFor(r2) || '') + item).slice(0, 800) };
      });

    // 접수번호는 서버가 담당자 채널에 실제로 전달한 뒤에만 받는다 — 실패하면 폼을 그대로 두고 다시 시도하게 한다
    return submitTicket({ lang, form, context: { ...context, thread: convo }, files: sentFiles.current }).then(result => {
      if (!result.ok) return result.reason;
      setThread(prev => [
        ...prev.map(m => (m.role === 'assistant' && m.id === msgId ? { ...m, escDone: true } : m)),
        { id: ++idSeq.current, role: 'assistant', resp: { kind: 'ticket', no: result.no, delivered: result.delivered } },
      ]);
      return null;
    });
  };

  // ───────────────────────── 입력창 (히어로/대화 공용) ─────────────────────────

  const inputBox = (compact: boolean) => (
    <div
      className="blueprint"
      role="group"
      aria-label={t.ariaAsk}
      onDragOver={e => {
        e.preventDefault();
        if (!dragOn) setDragOn(true);
      }}
      onDragLeave={e => {
        e.preventDefault();
        setDragOn(false);
      }}
      onDrop={e => {
        e.preventDefault();
        setDragOn(false);
        if (e.dataTransfer?.files) addFiles(e.dataTransfer.files);
      }}
      style={{
        position: 'relative',
        background: 'var(--color-bg)',
        boxShadow: 'var(--shadow-md)',
        border: 'none',
        borderTop: '2px solid var(--color-text)',
        borderBottom: '1px solid var(--color-text)',
        padding: compact ? '8px 12px 8px' : '14px 16px 12px',
      }}
    >
      {dragOn && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 5,
            display: 'grid',
            placeItems: 'center',
            background: 'color-mix(in srgb, var(--color-accent-100) 88%, transparent)',
            border: '1px dashed var(--color-accent)',
            fontFamily: 'var(--font-heading)',
            fontSize: 17,
            color: 'var(--color-accent-800)',
            pointerEvents: 'none',
          }}
        >
          {t.drop}
        </div>
      )}

      {files.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, padding: '4px 4px 6px' }}>
          {files.map((f, i) => (
            <span
              key={f.name + i}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                border: '1px solid var(--color-divider)',
                background: 'var(--color-surface)',
                padding: '4px 6px 4px 9px',
                fontSize: 12.5,
                maxWidth: '100%',
              }}
            >
              <span style={{ fontFamily: MONO, fontSize: 9, letterSpacing: '.08em', color: 'var(--color-accent-700)' }}>
                {f.kind.toUpperCase()}
              </span>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 200 }}>
                {f.name}
              </span>
              <span style={{ fontFamily: MONO, fontSize: 10, color: 'color-mix(in srgb, var(--color-text) 65%, transparent)' }}>
                {(f.size / 1048576).toFixed(1)}MB
              </span>
              <button
                type="button"
                onClick={() => setFiles(prev => prev.filter((_, j) => j !== i))}
                aria-label={t.ariaRemove}
                style={{
                  border: 'none',
                  background: 'transparent',
                  cursor: 'pointer',
                  color: 'color-mix(in srgb, var(--color-text) 65%, transparent)',
                  padding: '2px 4px',
                  fontSize: 13,
                  lineHeight: 1,
                }}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      <textarea
        id="q"
        aria-label={t.ariaAsk}
        rows={compact ? 2 : 4}
        value={text}
        maxLength={MAX_TEXT}
        onFocus={prefetchPow}
        onChange={e => setText(e.target.value)}
        placeholder={t.ph}
        onKeyDown={e => {
          // Enter = 전송, Shift+Enter = 줄바꿈, IME 조합 중에는 무시
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            doSend();
          }
        }}
        style={{
          width: '100%',
          minHeight: compact ? 54 : 150,
          maxHeight: compact ? 160 : 340,
          resize: 'vertical',
          border: 'none',
          background: 'transparent',
          color: 'var(--color-text)',
          fontFamily: 'var(--font-body)',
          fontSize: compact ? 16 : 18,
          lineHeight: 1.6,
          padding: compact ? '6px 8px 4px' : '10px 10px 8px',
        }}
      />

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          flexWrap: 'wrap',
          borderTop: '1px solid var(--color-divider)',
          padding: compact ? '6px 4px 0' : '9px 4px 2px',
        }}
      >
        <input
          type="file"
          ref={fileInput}
          multiple
          accept={ACCEPT}
          onChange={e => {
            if (e.target.files) addFiles(e.target.files);
            e.target.value = '';
          }}
          style={{ position: 'absolute', width: 1, height: 1, opacity: 0, overflow: 'hidden' }}
          aria-hidden="true"
          tabIndex={-1}
        />
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => fileInput.current?.click()}
          style={{ gap: 7, whiteSpace: 'nowrap', ...(compact ? { fontSize: 12.5, padding: '6px 10px' } : {}) }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
          </svg>
          {t.attach}
        </button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => doSend()}
          disabled={busy}
          style={{
            marginLeft: 'auto',
            whiteSpace: 'nowrap',
            gap: 8,
            ...(compact ? { padding: '8px 20px', fontSize: 14.5 } : { padding: '13px 32px', fontSize: 16.5 }),
          }}
        >
          {t.send}
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M5 12h14" />
            <path d="m12 5 7 7-7 7" />
          </svg>
        </button>
      </div>
    </div>
  );

  const securityLine = (compact: boolean) => (
    <p
      style={
        compact
          ? {
              margin: '6px 0 0',
              textAlign: 'center',
              fontSize: 10.5,
              color: 'color-mix(in srgb, var(--color-text) 65%, transparent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
            }
          : {
              // 블록 flex + fit-content + margin auto 로 가운데 정렬 — left/transform 꼼수는 RTL(아랍어)에서
              // 시작점이 오른쪽이라 화면 밖으로 밀려난다.
              margin: '12px auto 0',
              textAlign: 'center',
              fontSize: 12.5,
              color: 'color-mix(in srgb, var(--color-text) 78%, transparent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 7,
              flexWrap: 'wrap',
              background: 'color-mix(in srgb, var(--color-bg) 82%, transparent)',
              backdropFilter: 'blur(3px)',
              padding: '6px 14px',
              width: 'fit-content',
              maxWidth: '100%',
            }
      }
    >
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <rect x="3" y="11" width="18" height="11" rx="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>
      <span>{t.secureShort}</span>
    </p>
  );

  // 히어로 배경 그리드 (종이색 위 96px 오렌지 4% 그리드)
  const gridBg =
    'linear-gradient(color-mix(in srgb, var(--color-bg) 55%, transparent), var(--color-bg)),' +
    'repeating-linear-gradient(to right, transparent 0 95px, color-mix(in srgb, var(--color-accent) 4%, transparent) 95px 96px),' +
    'repeating-linear-gradient(to bottom, transparent 0 95px, color-mix(in srgb, var(--color-accent) 4%, transparent) 95px 96px)';

  // ───────────────────────── 렌더 ─────────────────────────

  if (!chatMode) {
    const hero = heroFont(lang);
    // 제목 서체를 첫 그림 전에 받는다 — 작은 파일(3~8KB)이라 기다려도 늦지 않다
    preload(hero.file, { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' });
    // 랜딩 — 핸드오프 히어로 A 그대로
    return (
      <>
        <section
          id="ask"
          style={{
            position: 'relative',
            scrollMarginTop: headerH,
            minHeight: '92svh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 'clamp(40px, 8vh, 64px) clamp(16px, 5vw, 20px) 48px',
            overflow: 'hidden',
            background: gridBg,
          }}
        >
          <div style={{ position: 'relative', zIndex: 2, width: 'min(980px,100%)' }}>
            {/* 헤드라인 — 2026-11-29 B안: «필요한 오링을 / [로고]에서 찾아보세요», 로고와 어울리는 가는 서체 (lib/heroFont) */}
            <h1
              style={{
                margin: '0 auto 14px',
                textAlign: 'center',
                fontFamily: hero.family,
                fontWeight: hero.weight,
                fontSize: 'clamp(22px, 3.8vw, 52px)',
                lineHeight: 1.32,
                letterSpacing: '-.01em',
                wordBreak: 'keep-all',
                textWrap: 'balance',
                maxWidth: 'min(100%, 24em)',
                color: 'var(--color-text)',
              }}
            >
              {t.h1a}
              <span style={{ display: 'block' }}>
                {t.h1b.split('{logo}').map((part, i) => {
                  // 로고 바로 뒤 낱말(«에서», «で», «.»)은 로고와 한 덩어리 — 휴대폰에서 «에서»만 다음 줄로 떨어지지 않게
                  const m = i > 0 ? part.match(/^[\u3000-\u30ff\u4e00-\u9fff\uff00-\uffef]/) ?? part.match(/^\S*/) : null;
                  const glued = m ? m[0] : '';
                  const rest = i > 0 ? part.slice(glued.length) : part;
                  return (
                  <span key={i}>
                    {i > 0 && (<span style={{ whiteSpace: 'nowrap' }}>
                      <span
                        className="hero-logo"
                        style={{
                          fontFamily: 'var(--font-logo), cursive',
                          fontWeight: 400,
                          // 로고 크기는 시안 그대로 — 둘레 글씨만 줄였다
                          fontSize: 'clamp(44px, 7.6vw, 106px)',
                          lineHeight: 1,
                          letterSpacing: '.005em',
                          whiteSpace: 'nowrap',
                          direction: 'ltr',
                          unicodeBidi: 'isolate',
                          verticalAlign: '-.12em',
                          marginInline: '.08em .18em',
                        }}
                      >
                        <span style={{ color: 'var(--color-accent)' }}>O</span>-Ring Solution
                      </span>
                      {glued}</span>
                    )}
                    {rest}
                  </span>
                  );
                })}
              </span>
            </h1>
            <p style={{ margin: '0 auto 26px', textAlign: 'center', fontSize: 'clamp(14px, 1.45vw, 17px)', fontWeight: 500, lineHeight: 1.55, color: 'color-mix(in srgb, var(--color-text) 78%, transparent)', maxWidth: '40em' }}>
              {t.h1sub}
            </p>
            {inputBox(false)}
            <TrustLine />
            {securityLine(false)}
          </div>
        </section>
      </>
    );
  }

  // 대화 모드 — 한 화면(헤더 제외) 안에서 스레드 + 하단 입력 도크. 문의서는 웹=오른쪽 패널, 휴대폰=탭 (2026-11-28)
  const tabStyle = (on: boolean): React.CSSProperties => ({
    border: 'none',
    padding: '11px 0',
    fontFamily: 'var(--font-heading)',
    fontWeight: 600,
    fontSize: 16,
    cursor: 'pointer',
    background: on ? 'var(--color-text)' : 'var(--color-bg)',
    color: on ? 'var(--color-bg)' : 'color-mix(in srgb, var(--color-text) 70%, transparent)',
  });
  const switchTab = (next: 'chat' | 'inq') => {
    setTab(next);
    // 탭을 바꾸면 대화창 맨 위(탭 줄)가 헤더 아래에 보이게
    requestAnimationFrame(alignAsk);
  };
  const showChat = wide || tab === 'chat';
  const showPanel = wide || tab === 'inq';

  return (
    <>
      <section
        id="ask"
        style={{
          position: 'relative',
          scrollMarginTop: headerH,
          // dvh — 모바일 가상 키보드가 열리면 뷰포트가 줄어 입력 도크가 함께 올라온다
          height: `calc(100dvh - ${headerH}px)`,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          background: gridBg,
        }}
      >

        {!wide && (
          <div role="tablist" aria-label={inq.title} style={{ position: 'relative', zIndex: 3, display: 'grid', gridTemplateColumns: '1fr 1fr', borderBottom: '2px solid var(--color-text)' }}>
            <button type="button" role="tab" aria-selected={tab === 'chat'} onClick={() => switchTab('chat')} style={tabStyle(tab === 'chat')}>
              {inq.tabChat}
            </button>
            <button type="button" role="tab" aria-selected={tab === 'inq'} onClick={() => switchTab('inq')} style={tabStyle(tab === 'inq')}>
              {inq.tabInq}{' '}
              <span style={{ display: 'inline-block', minWidth: 20, padding: '0 6px', marginInlineStart: 4, background: 'var(--color-accent-600)', color: '#fff', fontSize: 12, lineHeight: '18px', borderRadius: 9 }}>
                {sheet.length}
              </span>
            </button>
          </div>
        )}

        <div style={{ position: 'relative', zIndex: 2, flex: 1, minHeight: 0, display: 'flex' }}>
          <div style={{ flex: 1, minWidth: 0, display: showChat ? 'flex' : 'none', flexDirection: 'column' }}>
            <div
              ref={messagesRef}
              onScroll={e => {
                const el = e.currentTarget;
                stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
              }}
              id="rzBox"
              role="log"
              aria-live="polite"
              // 타이핑 애니메이션 중에는 낭독을 멈췄다가, 문장이 완성되면 한 번만 읽힌다 (글자마다 낭독 폭주 방지)
              aria-busy={busy || !anim.done}
              style={{ position: 'relative', flex: 1, overflowY: 'auto', padding: '18px 20px 8px' }}
            >
              <div style={{ maxWidth: 860, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
                {thread.length === 0 && sheet.length > 0 && (
                  <p style={{ margin: '8px 0', fontSize: 15, lineHeight: 1.6, background: 'var(--color-bg)', border: '1px solid var(--color-divider)', padding: '12px 14px' }}>
                    {inq.intro(sheet.length)}
                    {!wide && (
                      <button
                        type="button"
                        onClick={() => switchTab('inq')}
                        style={{ display: 'block', marginTop: 6, border: 'none', background: 'transparent', padding: 0, fontSize: 14, fontWeight: 600, color: 'var(--color-accent-700)', cursor: 'pointer' }}
                      >
                        {inq.view}
                      </button>
                    )}
                  </p>
                )}
                {thread.map(m =>
                  m.role === 'user' ? (
                    <div key={m.id} style={{ display: 'flex', justifyContent: 'flex-end', margin: '10px 0' }}>
                      <div
                        data-msg="user"
                        style={{
                          maxWidth: '78%',
                          background: 'var(--color-surface)',
                          border: '1px solid var(--color-divider)',
                          padding: '9px 14px',
                          fontSize: 15.5,
                          lineHeight: 1.6,
                          whiteSpace: 'pre-wrap',
                        }}
                      >
                        {m.files.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: m.text ? 6 : 0 }}>
                            {m.files.map(name => (
                              <span
                                key={name}
                                style={{
                                  fontFamily: MONO,
                                  fontSize: 10.5,
                                  border: '1px solid var(--color-divider)',
                                  background: 'var(--color-bg)',
                                  padding: '2px 8px',
                                }}
                              >
                                {name}
                              </span>
                            ))}
                          </div>
                        )}
                        {m.text}
                      </div>
                    </div>
                  ) : (
                    <div key={m.id} data-msg="assistant">
                      <ResponseCard
                        flat
                        sheetMode
                        resp={m.resp}
                        line={lineFor(m.resp)}
                        typed={anim.id === m.id ? anim.typed : ''}
                        typeDone={anim.id === m.id ? anim.done : true}
                        escDone={m.escDone}
                        onChip={onChip}
                        onEscSubmit={values => escSubmit(m.id, values)}
                      />
                      {m.touched && m.touched.length > 0 && (
                        <div style={{ padding: '0 16px 6px' }}>
                          <TouchedList touched={m.touched} lang={lang} onView={wide ? undefined : () => switchTab('inq')} />
                        </div>
                      )}
                    </div>
                  )
                )}
                {busy && (
                  <div style={{ maxWidth: 520, padding: '0 4px 14px' }}>
                    <StepBar phase={stepPhase} />
                    <div
                      role="status"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 9,
                        marginTop: 12,
                        padding: '0 4px',
                        fontSize: 13,
                        color: 'color-mix(in srgb, var(--color-text) 68%, transparent)',
                      }}
                    >
                      <span className="ai-dots" aria-hidden="true">
                        <i /><i /><i />
                      </span>
                      <span>{t.searching}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div style={{ position: 'relative', zIndex: 3, padding: '4px 20px 8px' }}>
              <div style={{ maxWidth: 860, margin: '0 auto' }}>
                {inputBox(true)}
                {securityLine(true)}
              </div>
            </div>
          </div>

          {showPanel && (
            <aside
              aria-label={inq.title}
              style={{
                width: wide ? 420 : '100%',
                boxSizing: 'border-box',
                flex: 'none',
                overflowY: 'auto',
                background: 'var(--color-bg)',
                borderInlineStart: wide ? '1px solid var(--color-divider)' : 'none',
                padding: '18px 20px 28px',
              }}
            >
              <InquiryPanel lang={lang} canSendEmpty={canAskAfterTicket(thread)} onSubmit={sheetSubmit} onFill={msg => { if (busy) return; if (!wide) switchTab('chat'); doSend(msg); }} />
            </aside>
          )}
        </div>

        {showChat && <MotionToggle style={{ right: wide ? 440 : 14, top: wide ? 10 : 54 }} />}
      </section>
    </>
  );
}
