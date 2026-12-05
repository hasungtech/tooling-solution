// 방문 → 견적 문의 깔때기 (2026-11-29 대표 결정: 노출·클릭은 있는데 문의 0건 — 어디서 빠지는지 숫자로 본다)
//
// · 단계마다 «한 방문(탭 세션)에서 처음 한 번»만 센다 → 단계별 방문 수 = 깔때기
// · 개인정보 없음: 쿠키·IP·문의 내용 저장 안 함. 단계 이름 · 첫 도착 페이지 종류 · 언어만 날짜별 숫자로
// · 검색 로봇·헤드리스 브라우저(자동 점검)는 서버에서 뺀다
import { LANGS, type Lang } from './i18n';

export const STEPS = ['visit', 'ask', 'answer', 'ask_fail', 'sheet_add', 'send_open', 'form_view', 'submit', 'ticket_ok', 'ticket_fail'] as const;
export type Step = (typeof STEPS)[number];
export const STEP_KO: Record<Step, string> = {
  visit: '방문', ask: 'AI에게 질문', answer: 'AI 답변 받음', ask_fail: 'AI 답변 실패', sheet_add: '문의서에 담음',
  send_open: '«보내기» 누름', form_view: '연락처 양식 봄', submit: '접수 시도', ticket_ok: '접수 완료', ticket_fail: '접수 실패',
};
export const PAGES = ['home', 'spec', 'index', 'guide', 'tool', 'material', 'other'] as const;
export type PageKind = (typeof PAGES)[number];
export const PAGE_KO: Record<PageKind, string> = { home: '홈', spec: '규격 페이지', index: '규격표', guide: '가이드', tool: '계산기', material: '재질·매체', other: '기타' };

export function pathInfo(path: string): { lang: Lang; page: PageKind } {
  const seg = path.split('?')[0].split('/').filter(Boolean);
  const lang = (LANGS as readonly string[]).includes(seg[0] ?? '') ? (seg.shift() as Lang) : 'en';
  const [a, b] = seg;
  const page: PageKind = !a ? 'home' : a === 'o-ring' ? (b ? 'spec' : 'index') : a === 'guides' ? 'guide' : a === 'tools' ? 'tool'
    : a === 'materials' || a === 'media' ? 'material' : 'other';
  return { lang, page };
}

const LAND_KEY = 'ors-fn-land';
const sent = new Set<string>();

/** 브라우저에서만 — 이 탭 세션에서 처음일 때만 보낸다 */
export function track(step: Step): void {
  if (typeof window === 'undefined' || location.pathname.startsWith('/admin')) return;
  try {
    let land = sessionStorage.getItem(LAND_KEY);
    if (!land) { land = JSON.stringify(pathInfo(location.pathname)); sessionStorage.setItem(LAND_KEY, land); }
    const k = `ors-fn-${step}`;
    if (sessionStorage.getItem(k) || sent.has(k)) return;
    sessionStorage.setItem(k, '1');
    const body = JSON.stringify({ step, ...JSON.parse(land) });
    if (!navigator.sendBeacon?.('/api/funnel', new Blob([body], { type: 'application/json' }))) fetch('/api/funnel', { method: 'POST', body, keepalive: true }).catch(() => {});
  } catch {
    // 저장소를 못 쓰는 브라우저 — 이 페이지에서 한 번만
    const k = `ors-fn-${step}`;
    if (sent.has(k)) return;
    sent.add(k);
    fetch('/api/funnel', { method: 'POST', body: JSON.stringify({ step, ...pathInfo(location.pathname) }), keepalive: true }).catch(() => {});
  }
}
