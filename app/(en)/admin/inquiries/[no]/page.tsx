// 백오피스 — 문의 상세 (/admin/inquiries/<접수번호>)
// 흐름: 단가·납기·추가 메시지 입력 → «AI로 회신·PI 작성» → 초안 확인·수정 → «고객에게 보내기» (회사 Gmail, PI 첨부)
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { isAdmin } from '@/lib/adminAuth';
import { countryKo } from '@/lib/geo';
import { DEFAULT_INCOTERM, FOLLOW_KO, getInquiry, getLastRates, piNoOf, setLastRate, STATUS_KO, updateInquiry, type Currency, type InquiryStatus, type Quote, type QuoteItem } from '@/lib/inquiries';
import { expiryOf, markDone } from '@/lib/followup';
import { draftFollowup } from '@/lib/followupAI';
import { hsGuess } from '@/lib/shipDocs';
import { sendCustomerMail } from '@/lib/mailer';
import { bankLines, buildPiPdf, CUR_KO, CURRENCIES, money, needsRate, piQuote, quoteTotal } from '@/lib/pi';
import { draftReply, rewriteFromKo, translateToKo } from '@/lib/replyAI';
import { piFromText } from '@/lib/piFromText';
import { reviseFromReply } from '@/lib/reviseFromReply';
import { reviewInquiry } from '@/lib/reviewAI';
import { ticketLinesText } from '@/lib/inquiryServer';
import { prefillRows } from '@/lib/piPrefill';
import { itemWeight, kg } from '@/lib/piWeight';
import Overview from './Overview';
import { PendingButton } from '../../PendingButton';
import { AdminNav, btn, btnPrimary, card, input, kst, page, small, td, th } from '../../ui';

export const dynamic = 'force-dynamic';
export const maxDuration = 180;
export const metadata: Metadata = { title: '문의 상세 | Tooling Solution', robots: { index: false, follow: false } };

const ROWS = 8;
const MAX_ROWS = 60;

/** 접수 때 저장한 대화 글(«고객: …» / «AI: …» 한 줄씩)을 말풍선으로 */
function threadTurns(thread: string): { who: '고객' | 'AI'; text: string }[] {
  const out: { who: '고객' | 'AI'; text: string }[] = [];
  for (const raw of thread.split('\n')) {
    const m = raw.match(/^(고객|AI):\s?(.*)$/);
    if (m) out.push({ who: m[1] as '고객' | 'AI', text: m[2] });
    else if (out.length && raw.trim()) out[out.length - 1].text += '\n' + raw;
  }
  return out;
}
const back = (no: string, q: string) => redirect(`/admin/inquiries/${no}?${q}`);

function readQuote(f: FormData): Quote {
  const items: QuoteItem[] = [];
  const n = Math.min(MAX_ROWS, Math.max(ROWS, Math.round(Number(f.get('rows')) || ROWS)));
  for (let i = 0; i < n; i++) {
    const desc = String(f.get(`desc_${i}`) ?? '').trim().slice(0, 300);
    const qty = Math.max(0, Math.round(Number(f.get(`qty_${i}`)) || 0));
    const price = Math.max(0, Number(String(f.get(`price_${i}`) ?? '').replace(/,/g, '')) || 0);
    if (desc && qty > 0) items.push({ desc, qty, price: Math.round(price * 10000) / 10000 });
  }
  return {
    items,
    leadTime: String(f.get('leadTime') ?? '').trim().slice(0, 200),
    ...incoOf(f),
    note: String(f.get('note') ?? '').trim().slice(0, 3000),
    validDays: Math.min(180, Math.max(1, Math.round(Number(f.get('validDays')) || 30))),
    ...curOf(f),
  };
}

/** 인도 조건 — 비우거나 기본값이면 저장하지 않는다(EXW Busan) */
function incoOf(f: FormData): Pick<Quote, 'incoterm'> {
  const v = String(f.get('incoterm') ?? '').replace(/\s+/g, ' ').trim().slice(0, 120);
  return v && v !== DEFAULT_INCOTERM ? { incoterm: v } : {};
}

/** PI 통화 + 적용 환율 (단가는 원화로 넣는다) */
function curOf(f: FormData): Pick<Quote, 'currency' | 'base' | 'rate'> {
  const c = String(f.get('currency') ?? 'USD') as Currency;
  const currency = (CURRENCIES as string[]).includes(c) ? c : 'USD';
  const rate = Number(String(f.get('rate') ?? '').replace(/,/g, '')) || 0;
  return { currency, base: 'KRW', ...(currency !== 'KRW' && rate > 0 ? { rate: Math.round(rate * 10000) / 10000 } : {}) };
}

async function setStatus(f: FormData) {
  'use server';
  if (!(await isAdmin())) redirect('/admin/usage?next=inquiries');
  const no = String(f.get('no'));
  const st = String(f.get('status')) as InquiryStatus;
  if (!(st in STATUS_KO)) back(no, 'e=status');
  await updateInquiry(no, { status: st });
  back(no, 'ok=status');
}

async function saveQuote(f: FormData) {
  'use server';
  if (!(await isAdmin())) redirect('/admin/usage?next=inquiries');
  const no = String(f.get('no'));
  const q = readQuote(f);
  await updateInquiry(no, { quote: q, status: 'drafting' });
  if (q.rate) await setLastRate(q.currency, q.rate);
  if (needsRate(q)) back(no, 'e=rate#quote');
  if (f.get('mode') !== 'ai') back(no, 'ok=quote');
  if (!q.items.length) back(no, 'e=noitems#quote');
  if (q.items.some(it => !(it.price > 0))) back(no, 'e=noprice#quote');
  const inq = await getInquiry(no);
  if (!inq) notFound();
  let err = '';
  try {
    const d = await draftReply(inq, q, piNoOf(no));
    await updateInquiry(no, { draft: { subject: d.subject, body: d.body, ko: d.ko, piNo: piNoOf(no), at: new Date().toISOString() } });
  } catch (e) {
    err = encodeURIComponent((e as Error).message.slice(0, 120));
  }
  back(no, err ? `e=ai&m=${err}#quote` : 'ok=draft#draft');
}

async function saveDraft(f: FormData) {
  'use server';
  if (!(await isAdmin())) redirect('/admin/usage?next=inquiries');
  const no = String(f.get('no'));
  const mode = String(f.get('mode') ?? 'save');
  const nl = (x: string) => x.replace(/\r\n/g, '\n');
  const subject = String(f.get('subject') ?? '').trim().slice(0, 200);
  const body = nl(String(f.get('body') ?? '')).slice(0, 12000);
  const koSubject = String(f.get('ko_subject') ?? '').trim().slice(0, 200);
  const koBody = nl(String(f.get('ko_body') ?? '')).slice(0, 12000);
  const cur = await getInquiry(no);
  if (!cur) notFound();
  const prev = cur!.draft;
  const custChanged = !prev || prev.subject !== subject || nl(prev.body) !== body;
  const koChanged = !!koBody && (!prev?.ko || prev.ko.subject !== koSubject || nl(prev.ko.body) !== koBody);
  const piNo = piNoOf(no);
  const now = new Date().toISOString();

  if (mode === 'apply') {
    // 한국어가 원본: 한국어를 고쳤으면 고객용을 다시 쓰고, 고객용만 고쳤으면 한국어를 다시 옮긴다
    try {
      if (koChanged || prev?.ko?.dirty) {
        const out = await rewriteFromKo({ subject: koSubject, body: koBody }, cur!.lang, cur!.lang_name);
        await updateInquiry(no, { draft: { ...out, piNo, at: now, ko: { subject: koSubject, body: koBody } } });
        back(no, 'ok=applied#draft');
      }
      const t = await translateToKo(subject, body);
      await updateInquiry(no, { draft: { subject, body, piNo, at: now, ko: t } });
    } catch (e) {
      if ((e as { digest?: string }).digest?.startsWith('NEXT_REDIRECT')) throw e;
      back(no, `e=ai&m=${encodeURIComponent((e as Error).message.slice(0, 120))}#draft`);
    }
    back(no, 'ok=ko#draft');
  }

  // 저장 (그대로) — 반영 전 상태를 표시해 둔다
  const ko = koBody
    ? { subject: koSubject, body: koBody, dirty: !!(prev?.ko?.dirty || koChanged), stale: !!(prev?.ko?.stale || (custChanged && !koChanged)) }
    : prev?.ko ? { ...prev.ko, stale: prev.ko.stale || custChanged } : undefined;
  await updateInquiry(no, { draft: { subject, body, piNo, at: custChanged ? now : prev!.at, ...(ko ? { ko } : {}) } });
  if (mode !== 'send') back(no, 'ok=saved#draft');

  // 보내기
  if (f.get('confirm') !== 'on') back(no, 'e=confirm#draft');
  if (cur!.quote && needsRate(cur!.quote)) back(no, 'e=rate#quote');
  if (cur!.quote?.items.some(it => !(it.price > 0))) back(no, 'e=noprice#quote');
  const inq = await getInquiry(no);
  if (!inq?.quote || !inq.quote.items.length) back(no, 'e=noitems');
  if (!subject || !body.trim()) back(no, 'e=empty#draft');
  if (!inq!.form.email) back(no, 'e=noemail#buyer');
  // 한국어 확인본 없이(또는 고친 뒤 다시 옮기지 않고) 나가지 않게 한다
  if (!inq!.draft?.ko || inq!.draft.ko.stale || inq!.draft.ko.dirty) back(no, 'e=kostale#draft');
  const pdf = Buffer.from(await buildPiPdf(inq!, inq!.quote!, piNo));
  const r = await sendCustomerMail({ to: inq!.form.email, subject, body, files: [{ filename: `${piNo}.pdf`, content: pdf, contentType: 'application/pdf' }] });
  if (!r.ok) back(no, `e=send&m=${encodeURIComponent(r.error ?? '')}#draft`);
  await updateInquiry(no, { status: 'replied', sent: [...(inq!.sent ?? []), { at: new Date().toISOString(), subject, piNo, to: inq!.form.email, messageId: r.messageId }] });
  back(no, 'ok=sent');
}

// ───────── 자동 팔로업 (lib/followup.ts · lib/ops.ts가 매일 초안을 만든다) ─────────
async function followAction(f: FormData) {
  'use server';
  if (!(await isAdmin())) redirect('/admin/usage?next=inquiries');
  const no = String(f.get('no'));
  const mode = String(f.get('mode'));
  const inq = await getInquiry(no);
  if (!inq) notFound();
  if (mode === 'make') {
    const kind = String(f.get('kind')) as keyof typeof FOLLOW_KO;
    if (!(kind in FOLLOW_KO)) back(no, 'e=status');
    try {
      const d = await draftFollowup(inq!, kind);
      await updateInquiry(no, { followup: { kind, ...d, at: new Date().toISOString() } });
    } catch (e) { back(no, `e=ai&m=${encodeURIComponent((e as Error).message.slice(0, 120))}#followup`); }
    back(no, 'ok=fumade#followup');
  }
  const fu = inq!.followup;
  if (!fu) back(no, 'e=nofu#followup');
  if (mode === 'skip') {
    await updateInquiry(no, { followup: undefined, followDone: markDone(inq!.followDone, fu!.kind) });
    back(no, 'ok=fuskip#followup');
  }
  const subject = String(f.get('fu_subject') ?? '').trim().slice(0, 200);
  const body = String(f.get('fu_body') ?? '').slice(0, 8000);
  if (!subject || !body.trim()) back(no, 'e=empty#followup');
  if (mode === 'save') { await updateInquiry(no, { followup: { ...fu!, subject, body } }); back(no, 'ok=saved#followup'); }
  if (f.get('confirm') !== 'on') back(no, 'e=confirm#followup');
  if (!inq!.form.email) back(no, 'e=noemail#buyer');
  const last = [...(inq!.sent ?? [])].reverse().find(x => x.messageId);
  const r = await sendCustomerMail({ to: inq!.form.email, subject, body, inReplyTo: last?.messageId });
  if (!r.ok) back(no, `e=send&m=${encodeURIComponent(r.error ?? '')}#followup`);
  await updateInquiry(no, {
    followup: undefined, followDone: markDone(inq!.followDone, fu!.kind),
    sent: [...(inq!.sent ?? []), { at: new Date().toISOString(), subject, piNo: piNoOf(no), to: inq!.form.email, messageId: r.messageId, kind: fu!.kind }],
  });
  back(no, 'ok=fusent#followup');
}

/** 고객 답장에서 AI가 추천한 상태로 바꾸기 */
async function applySuggest(f: FormData) {
  'use server';
  if (!(await isAdmin())) redirect('/admin/usage?next=inquiries');
  const no = String(f.get('no'));
  const st = String(f.get('status')) as InquiryStatus;
  if (!(st in STATUS_KO)) back(no, 'e=status');
  await updateInquiry(no, { status: st });
  back(no, 'ok=status#replies');
}

/** 선적 서류 (CI·PL) 입력 */
async function saveShip(f: FormData) {
  'use server';
  if (!(await isAdmin())) redirect('/admin/usage?next=inquiries');
  const no = String(f.get('no'));
  const num = (k: string) => Math.max(0, Number(String(f.get(k) ?? '').replace(/,/g, '')) || 0);
  const str = (k: string, n = 200) => String(f.get(k) ?? '').trim().slice(0, n);
  await updateInquiry(no, { ship: { cartons: Math.round(num('cartons')), grossKg: Math.round(num('grossKg') * 1000) / 1000, dims: str('dims'), shipDate: str('shipDate', 20), hs: str('hs', 60), marks: str('marks'), at: new Date().toISOString() } });
  back(no, 'ok=ship#ship');
}

/** 고객 답장으로 견적 칸 고치기 — 바뀐 점·새 품목 단가는 담당자가 확인 */
async function reviseQuote(f: FormData) {
  'use server';
  if (!(await isAdmin())) redirect('/admin/usage?next=inquiries');
  const no = String(f.get('no'));
  const inq = await getInquiry(no);
  if (!inq) notFound();
  const r = inq!.replies?.find(x => x.id === String(f.get('reply')));
  if (!r) back(no, 'e=noreply#replies');
  let rev;
  try { rev = await reviseFromReply(inq!, r!); } catch (e) { back(no, `e=ai&m=${encodeURIComponent((e as Error).message.slice(0, 120))}#quote`); }
  if (!rev!.items.length) back(no, `e=noitems&w=${encodeURIComponent(rev!.warnings.join(' · '))}#quote`);
  const old = inq!.quote;
  await updateInquiry(no, {
    quote: { items: rev!.items, leadTime: old?.leadTime ?? '', note: old?.note ?? '', validDays: old?.validDays ?? 30, currency: old?.currency ?? 'USD', base: 'KRW', ...(old?.rate ? { rate: old.rate } : {}), ...(old?.incoterm ? { incoterm: old.incoterm } : {}) } as Quote,
    status: 'drafting',
    draft: undefined, // 예전 단가로 쓴 회신 초안은 버린다 — 고친 견적으로 다시 작성
  });
  const w = [...rev!.changes.map(c => `바뀜: ${c}`), ...rev!.warnings].join(' · ').slice(0, 900);
  back(no, `ok=revised${w ? `&w=${encodeURIComponent(w)}` : ''}#quote`);
}

async function fillFromText(f: FormData) {
  'use server';
  if (!(await isAdmin())) redirect('/admin/usage?next=inquiries');
  const no = String(f.get('no'));
  const text = String(f.get('text') ?? '').trim();
  if (!text) back(no, 'e=notext#fill');
  const inq = await getInquiry(no);
  if (!inq) notFound();
  let r;
  try { r = await piFromText(text, MAX_ROWS); } catch (e) { back(no, `e=ai&m=${encodeURIComponent((e as Error).message.slice(0, 120))}#fill`); }
  const old = inq!.quote;
  const quote: Quote = {
    items: r!.items.length ? r!.items : old?.items ?? [],
    leadTime: r!.leadTime || old?.leadTime || '',
    note: r!.note || old?.note || '',
    validDays: r!.validDays ?? old?.validDays ?? 30,
    currency: old?.currency ?? 'USD',
    base: 'KRW',
    ...(old?.rate ? { rate: old.rate } : {}),
    ...(r!.incoterm || old?.incoterm ? { incoterm: r!.incoterm || old?.incoterm } : {}),
  };
  // 구매자 칸은 비어 있는 것만 채운다 (사이트 문의의 고객 정보는 덮지 않는다)
  const b = r!.buyer;
  const form = { ...inq!.form };
  (['company', 'name', 'email', 'phone', 'address'] as const).forEach(k => { if (!form[k] && b[k]) form[k] = b[k]; });
  await updateInquiry(no, { quote, form, ...(inq!.country ? {} : { country: b.country }), status: inq!.status === 'new' ? 'drafting' : inq!.status });
  const w = r!.warnings.join(' · ').slice(0, 600);
  back(no, `ok=filled${w ? `&w=${encodeURIComponent(w)}` : ''}#quote`);
}

async function saveBuyer(f: FormData) {
  'use server';
  if (!(await isAdmin())) redirect('/admin/usage?next=inquiries');
  const no = String(f.get('no'));
  const inq = await getInquiry(no);
  if (!inq) notFound();
  const g = (k: string, n: number) => String(f.get(k) ?? '').trim().slice(0, n);
  const email = g('email', 200);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) back(no, 'e=email#buyer');
  const country = g('country', 2).toUpperCase();
  await updateInquiry(no, {
    form: { ...inq.form, company: g('company', 200), name: g('name', 100), email, phone: g('phone', 50), address: g('address', 300) },
    country: /^[A-Z]{2}$/.test(country) ? country : '',
  });
  back(no, 'ok=buyer#buyer');
}

async function runReview(f: FormData) {
  'use server';
  if (!(await isAdmin())) redirect('/admin/usage?next=inquiries');
  const no = String(f.get('no'));
  const inq = await getInquiry(no);
  if (!inq) notFound();
  try {
    const review = await reviewInquiry({
      thread: inq!.context.thread, query: inq!.context.query, lines: ticketLinesText(inq!.lines ?? []),
      files: inq!.files.map(x => x.name), lang: inq!.lang_name, country: inq!.country,
    });
    await updateInquiry(no, { review, reviewError: '' });
  } catch (e) {
    back(no, `e=ai&m=${encodeURIComponent((e as Error).message.slice(0, 120))}#review`);
  }
  back(no, 'ok=review#review');
}

const MSG: Record<string, string> = {
  status: '상태를 바꿨습니다.', quote: '견적을 저장했습니다.', draft: 'AI가 회신 초안과 PI를 만들었습니다. 내용을 확인하고 고쳐서 보내세요.',
  saved: '초안을 저장했습니다.', review: 'AI 검토를 새로 만들었습니다.', ko: '고객용 메일을 한국어로 다시 옮겼습니다.', applied: '고친 한국어대로 고객용 메일을 다시 썼습니다. 오른쪽을 확인하고 보내세요.', filled: '글을 읽어 견적 칸을 채웠습니다. 숫자를 꼭 확인하세요.', buyer: '구매자 정보를 저장했습니다.', sent: '고객에게 보냈습니다 (회사 Gmail 보낸편지함에도 남습니다).',
  revised: '고객 답장대로 견적 칸을 고쳤습니다. 바뀐 점과 새 품목 단가를 확인하고 «AI로 회신·PI 작성»을 누르세요.',
  fumade: '팔로업 초안을 만들었습니다.', fuskip: '이번 팔로업은 건너뛰었습니다.', fusent: '팔로업 메일을 보냈습니다.', ship: '선적 서류 정보를 저장했습니다.',
};
const ERR: Record<string, string> = {
  noitems: '품목을 1줄 이상 넣어 주세요 (설명 + 수량).', rate: '원화가 아닌 통화로 PI를 만들려면 «적용 환율»을 넣어 주세요 (예: 1 USD = 1,380원). 견적은 저장했습니다.', ai: 'AI 작성에 실패했습니다', confirm: '«보내기 전에 확인했습니다»에 체크해 주세요.',
  empty: '제목과 본문을 넣어 주세요.', kostale: '한국어본과 고객용 메일이 서로 다릅니다 — «고친 내용 반영»을 누른 뒤 보내 주세요.', notext: '읽을 글을 붙여 넣어 주세요.', email: '이메일 형식이 맞지 않습니다.', noemail: '받는 사람 이메일이 없습니다 — 위 «구매자 정보»에 넣어 주세요.', send: '메일 발송에 실패했습니다 — Gmail 앱 비밀번호(SMTP) 설정을 확인하세요', status: '알 수 없는 상태입니다.', nofu: '팔로업 초안이 없습니다.', noprice: '단가가 빈 품목이 있습니다 — 모든 줄에 단가(원)를 넣어야 PI·회신을 만들 수 있어요.', noreply: '답장을 찾지 못했습니다.',
};

/** 결과 안내를 그 결과가 나온 칸 안에도 — 주소의 #칸으로 내려가면 맨 위 안내가 안 보이기 때문 (2026-11-29 대표 실사용: «눌러도 반응 없음») */
const SEC: Record<string, string> = {
  rate: 'quote', noitems: 'quote', noprice: 'quote', revised: 'quote', ai: 'quote', quote: 'quote', filled: 'quote',
  confirm: 'draft', kostale: 'draft', empty: 'draft', send: 'draft', saved: 'draft', applied: 'draft', ko: 'draft', draft: 'draft', sent: 'draft',
  nofu: 'followup', fumade: 'followup', fuskip: 'followup', fusent: 'followup', ship: 'ship',
};
function Flash({ at, ok, e, m }: { at: string; ok?: string; e?: string; m?: string }) {
  if (e && SEC[e] === at) return <div role="alert" style={{ ...card, background: '#fef3f2', borderColor: '#fda29b', color: '#b42318', margin: '0 0 10px', fontWeight: 600 }}>⚠ {ERR[e] ?? '오류'}{m ? ` — ${m}` : ''}</div>;
  if (ok && SEC[ok] === at && MSG[ok]) return <div role="status" style={{ ...card, background: '#eaf5ee', borderColor: '#a8d5b9', margin: '0 0 10px' }}>✓ {MSG[ok]}</div>;
  return null;
}

export default async function InquiryPage({ params, searchParams }: { params: Promise<{ no: string }>; searchParams: Promise<{ ok?: string; e?: string; m?: string; w?: string }> }) {
  if (!(await isAdmin())) redirect('/admin/usage?next=inquiries');
  const { no } = await params;
  const { ok, e, m, w } = await searchParams;
  const q = await getInquiry(no);
  if (!q) notFound();
  const quote = q.quote;
  const piNo = piNoOf(no);
  // 견적이 아직 없으면 고객 문의서 줄로 자동 채움 — 단가만 넣으면 PI가 나간다
  const pre = quote?.items.length ? [] : prefillRows(q.lines);
  const asked = (q.lines ?? []).filter(l => !l.on || l.status === 'question');
  const base: { desc: string; qty: number | null; price?: number; todo?: string[] }[] = quote?.items.length ? quote.items : pre;
  const nRows = Math.min(MAX_ROWS, Math.max(ROWS, base.length + 2));
  const rows = Array.from({ length: nRows }, (_, i) => base[i]);
  const todos = pre.flatMap((r, i) => r.todo.map(t => `${i + 1}번 줄: ${t}`));
  const bankMissing = bankLines(quote?.currency ?? 'USD')[0].startsWith('Bank details will');
  const lastRates = await getLastRates();
  const legacy = !!quote && !quote.base; // 예전 견적 — 단가가 이미 USD
  const curSel: Currency = quote?.currency ?? 'USD';
  const rateVal = quote?.rate ?? lastRates[curSel] ?? '';
  const pq = quote && !needsRate(quote) ? piQuote(quote) : null;
  const ex = expiryOf(q);
  const ship = q.ship;

  return (
    <main style={page}>
      <AdminNav at="inquiries" />
      <p style={{ margin: '0 0 8px' }}><Link href="/admin/inquiries" style={{ color: '#1a56db' }}>← 문의 목록</Link></p>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'baseline' }}>
        <h1 style={{ fontSize: 22, margin: 0 }}>{q.no}{q.manual && <span style={{ fontSize: 13, marginLeft: 8, padding: '2px 8px', borderRadius: 999, background: '#1a1f2b', color: '#fff', verticalAlign: 'middle' }}>직접 작성</span>} <span style={{ fontSize: 15, fontWeight: 500, color: '#5b6372' }}>· {kst(q.ts)} (한국)</span></h1>
        <form action={setStatus} style={{ display: 'flex', gap: 6 }}>
          <input type="hidden" name="no" value={q.no} />
          <select name="status" defaultValue={q.status} style={{ ...input, width: 'auto' }}>
            {(Object.keys(STATUS_KO) as InquiryStatus[]).map(s => <option key={s} value={s}>{STATUS_KO[s]}</option>)}
          </select>
          <button type="submit" style={btn}>상태 저장</button>
        </form>
      </div>
      {ok && MSG[ok] && <div style={{ ...card, background: '#eaf5ee', borderColor: '#a8d5b9', marginTop: 12 }}>{MSG[ok]}</div>}
      {w && <div style={{ ...card, background: '#fffaeb', borderColor: '#fedf89', color: '#7a4b00', marginTop: 8 }}><b>확인할 것</b>{w.split(' · ').map(x => <div key={x}>• {x}</div>)}</div>}
      {e && <div style={{ ...card, background: '#fef3f2', borderColor: '#fda29b', color: '#b42318', marginTop: 12 }}>{ERR[e] ?? '오류'}{m ? ` — ${m}` : ''}</div>}

      {ex && ex.state !== 'ok' && (
        <div style={{ ...card, marginTop: 12, background: ex.state === 'expired' ? '#fef3f2' : '#fffaeb', borderColor: ex.state === 'expired' ? '#fda29b' : '#fedf89' }}>
          {ex.state === 'expired' ? `견적 유효기간이 끝났습니다 (${ex.until.toISOString().slice(0, 10)}). 아래 «자동 팔로업»에 재견적 안내 초안이 준비됩니다.` : `견적 유효기간이 ${ex.daysLeft}일 남았습니다 (${ex.until.toISOString().slice(0, 10)}까지).`}
        </div>
      )}
      {q.replies && q.replies.length > 0 && (
        <section id="replies" style={{ ...card, marginTop: 14, background: '#fff' }}>
          <h2 style={{ fontSize: 16, margin: '0 0 8px' }}>고객 답장 ({q.replies.length}) <span style={{ ...small, fontWeight: 400 }}>— 회사 메일함에서 자동으로 붙임</span></h2>
          {[...q.replies].reverse().map(r => (
            <div key={r.id} style={{ borderTop: '1px solid #eef0f3', padding: '10px 0' }}>
              <div style={small}>{kst(r.at)} · {r.from} · {r.subject}</div>
              {r.summaryKo && <div style={{ fontSize: 14, margin: '4px 0', fontWeight: 600 }}>{r.summaryKo}</div>}
              {r.todoKo && r.todoKo.length > 0 && <div style={{ fontSize: 14, color: '#7a4b00' }}>{r.todoKo.map(t => <div key={t}>☐ {t}</div>)}</div>}
              <details style={{ marginTop: 4 }}><summary style={{ ...small, cursor: 'pointer' }}>원문 보기</summary><pre style={{ whiteSpace: 'pre-wrap', fontSize: 13, background: '#f6f7f9', padding: 8, borderRadius: 6 }}>{r.text}</pre></details>
              <form action={reviseQuote} style={{ marginTop: 6, display: 'inline-block', marginRight: 6 }}>
                <input type="hidden" name="no" value={q.no} /><input type="hidden" name="reply" value={r.id} />
                <PendingButton style={btnPrimary} busy="AI가 답장을 읽고 견적 고치는 중…">이 답장으로 견적 고치기</PendingButton>
              </form>
              {r.suggest && r.suggest !== q.status && (
                <form action={applySuggest} style={{ marginTop: 6 }}>
                  <input type="hidden" name="no" value={q.no} /><input type="hidden" name="status" value={r.suggest} />
                  <button type="submit" style={btn}>추천: 상태를 «{STATUS_KO[r.suggest]}»(으)로 바꾸기</button>
                </form>
              )}
            </div>
          ))}
        </section>
      )}
      <Overview q={q} reviewAction={runReview} />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(300px, 100%), 1fr))', gap: 12, marginTop: 14 }}>
        <section style={card}>
          <h2 style={{ fontSize: 15, margin: '0 0 8px' }}>고객</h2>
          <table style={{ borderCollapse: 'collapse', width: '100%' }}><tbody>
            {[['회사', q.form.company || '—'], ['담당자', q.form.name], ['이메일', q.form.email], ['전화', q.form.phone || '—'], ['회신 선호', q.form.pref || '—'],
              ['나라', q.country ? countryKo(q.country) : '—'], ['언어', q.lang_name]].map(([k, v]) => (
              <tr key={k}><td style={{ ...td, ...small, width: 80, padding: '5px 8px' }}>{k}</td><td style={{ ...td, padding: '5px 8px' }}>{v}</td></tr>
            ))}
          </tbody></table>
        </section>
        <section style={card}>
          <h2 style={{ fontSize: 15, margin: '0 0 8px' }}>요청 내용 (AI 정리)</h2>
          <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: 14, margin: 0 }}>{q.context.draft || q.context.why || '—'}</pre>
          <h3 style={{ fontSize: 13, margin: '12px 0 4px', color: '#5b6372' }}>고객 원문</h3>
          <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: 14, margin: 0 }}>{q.context.query || '—'}</pre>
          {q.files.length > 0 && (
            <>
              <h3 style={{ fontSize: 13, margin: '12px 0 4px', color: '#5b6372' }}>첨부 ({q.files.length})</h3>
              {q.files.map(f => (
                <div key={f.name + f.size} style={{ fontSize: 14 }}>📎 {f.url ? <a href={f.url} target="_blank" rel="noreferrer">{f.name}</a> : f.name} <span style={small}>({Math.max(1, Math.round(f.size / 1024))} KB{f.url ? '' : ' · 메일 첨부로만 전달됨'})</span></div>
              ))}
            </>
          )}
        </section>
      </div>
      {q.context.thread && (
        <section style={{ ...card, marginTop: 12, background: '#fff' }}>
          <h2 style={{ fontSize: 15, margin: '0 0 10px' }}>AI와 나눈 대화 <span style={{ ...small, fontWeight: 400 }}>· 고객이 접수 전에 AI와 상담한 내용 그대로</span></h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 520, overflowY: 'auto', padding: '2px 4px' }}>
            {threadTurns(q.context.thread).map((t, i) => (
              <div key={i} style={{ alignSelf: t.who === '고객' ? 'flex-end' : 'flex-start', maxWidth: '82%' }}>
                <div style={{ ...small, fontSize: 12, textAlign: t.who === '고객' ? 'right' : 'left', marginBottom: 2 }}>{t.who === '고객' ? '고객' : 'AI'}</div>
                <div style={{ whiteSpace: 'pre-wrap', fontSize: 14, lineHeight: 1.6, padding: '8px 12px', borderRadius: 12, background: t.who === '고객' ? '#1a1f2b' : '#f1f2f4', color: t.who === '고객' ? '#fff' : '#1a1f2b' }}>{t.text}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      <details id="buyer" open={!!q.manual || e === 'noemail' || e === 'email'} style={{ ...card, marginTop: 12 }}>
        <summary style={{ cursor: 'pointer', fontWeight: 600 }}>구매자 정보 (PI의 BUYER 칸 · 메일 받는 사람)</summary>
        <form action={saveBuyer} style={{ marginTop: 10 }}>
          <input type="hidden" name="no" value={q.no} />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))', gap: 10 }}>
            <label><div style={small}>회사 (영문)</div><input name="company" defaultValue={q.form.company} style={input} /></label>
            <label><div style={small}>담당자</div><input name="name" defaultValue={q.form.name} style={input} /></label>
            <label><div style={small}>이메일 (회신 받는 주소)</div><input name="email" defaultValue={q.form.email} style={input} /></label>
            <label><div style={small}>전화</div><input name="phone" defaultValue={q.form.phone} style={input} /></label>
            <label style={{ gridColumn: '1 / -1' }}><div style={small}>주소 (영문, 한 줄)</div><input name="address" defaultValue={q.form.address ?? ''} style={input} /></label>
            <label><div style={small}>나라 코드 (예: US, TW, DE)</div><input name="country" defaultValue={q.country} maxLength={2} style={input} /></label>
          </div>
          <button type="submit" style={{ ...btn, marginTop: 10 }}>구매자 정보 저장</button>
        </form>
      </details>

      <section id="fill" style={{ ...card, marginTop: 16, background: '#fff' }}>
        <h2 style={{ fontSize: 17, margin: '0 0 4px' }}>글로 채우기 <span style={{ ...small, fontWeight: 400 }}>— 붙여 넣으면 AI가 아래 견적 칸을 채웁니다</span></h2>
        <p style={{ ...small, margin: '0 0 8px' }}>고객 메일·메신저 내용이나 «AS568-259 FKM 100개 개당 1.85달러, 납기 2주» 같은 메모를 그대로 붙여 넣으세요. 글에 없는 숫자는 채우지 않고 «확인할 것»으로 알려 줍니다.</p>
        <form action={fillFromText}>
          <input type="hidden" name="no" value={q.no} />
          <textarea name="text" rows={5} placeholder="예) AS568-259 FKM 75 검정 100개 개당 1.85불 / AS568-152 NBR 200개 0.42불 / DHL 운송비 45불 / 납기 결제 후 2~3주" style={{ ...input, resize: 'vertical' }} />
          <button type="submit" style={{ ...btnPrimary, marginTop: 8 }}>글 읽고 채우기</button>
          <span style={{ ...small, marginLeft: 8 }}>품목은 새로 바꾸고, 납기·비고는 글에 있을 때만 바꿉니다.</span>
        </form>
      </section>

      <section id="quote" style={{ ...card, marginTop: 16, background: '#fff' }}>
        <h2 style={{ fontSize: 17, margin: '0 0 4px' }}>① 견적 입력 <span style={{ ...small, fontWeight: 400 }}>— 단가는 원화로, PI 통화·적용 환율은 아래에서</span></h2>
        <Flash at="quote" ok={ok} e={e} m={m} />
        {w && (ok === 'revised' || ok === 'filled' || e === 'noitems') && <div style={{ ...card, background: '#fffaeb', borderColor: '#fedf89', color: '#7a4b00', margin: '0 0 10px' }}><b>확인할 것</b>{w.split(' · ').map(x => <div key={x}>• {x}</div>)}</div>}
        {asked.length > 0 && pre.length === 0 && <div style={{ ...small, background: '#eef6ff', border: '1px solid #c8defa', borderRadius: 8, padding: '6px 10px', margin: '0 0 10px' }}>견적 제외 — 고객이 물어만 본 품목: <b>{asked.map(l => l.label).join(', ')}</b> → «AI로 회신»이 회신 메일에서 답하고, 견적을 원하면 수량·재질을 보내 달라고 씁니다.</div>}
        <p style={{ ...small, margin: '0 0 10px' }}>PI에 그대로 들어가므로 <b>품목 설명은 영어로</b> 써 주세요 (예: O-ring AS568-259, FKM, black). 결제는 100% T/T in advance. 인도 조건은 기본 EXW Busan — 고객이 다른 조건(CIF·DAP 등)을 원하면 아래 «인도 조건»에 적으세요.</p>
        <form action={saveQuote}>
          <input type="hidden" name="no" value={q.no} />
          <input type="hidden" name="rows" value={nRows} />
          {pre.length > 0 && (
            <div style={{ background: '#eef6ff', border: '1px solid #c8defa', borderRadius: 8, padding: '8px 12px', margin: '0 0 10px', fontSize: 14 }}>
              <b>고객 문의서로 자동 채움 ({pre.length}줄)</b> — 품목 설명·수량이 들어가 있습니다. <b>단가만 넣고</b> 저장하세요. 순중량은 PI에 자동으로 계산됩니다.
              {todos.length > 0 && <div style={{ marginTop: 6, color: '#7a4b00' }}>{todos.map(t => <div key={t}>☐ {t}</div>)}</div>}
              <div style={{ ...small, marginTop: 4 }}>수량이 빈 줄은 저장되지 않습니다 — 고객에게 확인 후 넣어 주세요.</div>
              {asked.length > 0 && <div style={{ marginTop: 6 }}>견적 제외 — 고객이 물어만 본 품목: <b>{asked.map(l => l.label).join(', ')}</b> → «AI로 회신»을 누르면 회신 메일에서 질문에 답하고, 견적을 원하면 수량·재질을 보내 달라고 씁니다.</div>}
            </div>
          )}
          <div style={{ overflowX: 'auto' }}>
            <table style={{ borderCollapse: 'collapse', width: '100%', minWidth: 640 }}>
              <thead><tr><th style={th}>#</th><th style={th}>품목 설명 (영문)</th><th style={th}>수량</th><th style={th}>{legacy ? '단가 (USD · 예전 견적)' : '단가 (원)'}</th><th style={th}>순중량</th><th style={th}>금액</th></tr></thead>
              <tbody>
                {rows.map((it, i) => (
                  <tr key={i}>
                    <td style={{ ...td, ...small }}>{i + 1}</td>
                    <td style={td}><input name={`desc_${i}`} defaultValue={it?.desc ?? ''} style={input} /></td>
                    <td style={{ ...td, width: 90 }}><input name={`qty_${i}`} defaultValue={it?.qty ?? ''} inputMode="numeric" style={input} /></td>
                    <td style={{ ...td, width: 110 }}><input name={`price_${i}`} defaultValue={it?.price ?? ''} inputMode="decimal" style={input} /></td>
                    <td style={{ ...td, width: 90, textAlign: 'right', ...small }}>{it?.qty ? (w => (w ? `${kg(w.total_kg)} kg` : '—'))(itemWeight(it.desc, it.qty)) : ''}</td>
                    <td style={{ ...td, width: 130, textAlign: 'right' }}>{it?.qty && it.price ? (legacy ? money(it.qty * it.price) : `₩${money(it.qty * it.price, 'KRW')}`) : ''}{it?.qty && it.price && pq && !legacy && pq.currency !== 'KRW' && pq.items[i] ? <div style={small}>{pq.currency} {money(pq.items[i].qty * pq.items[i].price, pq.currency)}</div> : null}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end', marginTop: 10, padding: '10px 12px', background: '#f6f7f9', borderRadius: 8 }}>
            <label><div style={small}>PI 통화</div>
              <select name="currency" defaultValue={curSel} style={{ ...input, width: 160 }}>
                {CURRENCIES.map(c => <option key={c} value={c}>{c} · {CUR_KO[c]}</option>)}
              </select></label>
            <label><div style={small}>적용 환율 — 1 통화 = ? 원 (원화 PI면 비워 두세요)</div>
              <input name="rate" defaultValue={rateVal} inputMode="decimal" placeholder="예) USD 1380 · JPY 9.2 · CNY 190 · EUR 1500" style={{ ...input, width: 300, ...(!rateVal && curSel !== 'KRW' ? { borderColor: '#d92d20', background: '#fff6f5' } : {}) }} />
              {!rateVal && curSel !== 'KRW' && <div style={{ ...small, color: '#b42318', fontWeight: 600, marginTop: 2 }}>필수 — 환율이 없으면 PI·회신을 만들 수 없어요</div>}</label>
            <div style={{ ...small, flex: '1 1 220px' }}>실시간 환율로 바꾸지 않아요 — 여기 넣은 환율로만 환산해 PI에 들어갑니다. 통화별 마지막 환율이 다음 견적에 미리 채워져요.</div>
          </div>
          {quote && quote.items.length > 0 && (
            <p style={{ textAlign: 'right', fontWeight: 700, margin: '8px 4px' }}>
              {legacy ? `합계 USD ${money(quoteTotal(quote))}` : `합계 ₩${money(quoteTotal(quote), 'KRW')}`}
              {pq && !legacy && pq.currency !== 'KRW' && <> → PI <span style={{ color: '#c64a1f' }}>{pq.currency} {money(quoteTotal(pq), pq.currency)}</span> <span style={{ ...small, fontWeight: 400 }}>(1 {pq.currency} = {quote.rate?.toLocaleString('en-US')}원)</span></>}
              {needsRate(quote) && <span style={{ color: '#b42318', fontWeight: 400 }}> · 적용 환율이 없어 PI를 만들 수 없어요</span>}
            </p>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))', gap: 10, marginTop: 8 }}>
            <label><div style={small}>납기 (영문, 예: 10 working days after payment)</div><input name="leadTime" defaultValue={quote?.leadTime ?? ''} style={input} /></label>
            <label><div style={small}>인도 조건 (Incoterms · 비우면 EXW Busan)</div><input name="incoterm" defaultValue={quote?.incoterm ?? ''} placeholder="예) DAP Hamburg, Germany · CIF Ho Chi Minh port" list="inco-list" style={input} />
              <datalist id="inco-list"><option value="EXW Busan, Korea" /><option value="FOB Busan, Korea" /><option value="FCA Incheon Airport, Korea" /><option value="CIF " /><option value="CIP " /><option value="DAP " /></datalist></label>
            <label><div style={small}>유효기간 (일)</div><input name="validDays" defaultValue={quote?.validDays ?? 30} inputMode="numeric" style={input} /></label>
          </div>
          <label style={{ display: 'block', marginTop: 10 }}><div style={small}>고객에게 추가로 전할 말 (한국어로 써도 AI가 고객 언어로 옮깁니다)</div>
            <textarea name="note" defaultValue={quote?.note ?? ''} rows={3} style={{ ...input, resize: 'vertical' }} /></label>
          <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
            <PendingButton name="mode" value="ai" style={btnPrimary} busy="AI가 회신·PI 작성 중… (30초~1분)">AI로 회신·PI 작성</PendingButton>
            <PendingButton name="mode" value="save" style={btn} busy="저장 중…">견적만 저장</PendingButton>
            {quote && quote.items.length > 0 && <a href={`/admin/inquiries/${q.no}/pi`} target="_blank" rel="noreferrer" style={{ ...btn, textDecoration: 'none', color: '#1a1f2b' }}>PI 미리보기 ({piNo})</a>}
          </div>
          {bankMissing && <p style={{ ...small, color: '#9a6700', marginTop: 8 }}>※ 입금 계좌가 아직 설정되지 않아 PI에 «Bank details will be provided separately»로 나옵니다.</p>}
        </form>
      </section>

      <section id="draft" style={{ ...card, marginTop: 16, background: '#fff' }}>
        <h2 style={{ fontSize: 17, margin: '0 0 4px' }}>② 회신 메일 (고객: {q.form.email})</h2>
        <Flash at="draft" ok={ok} e={e} m={m} />
        {q.draft ? (
          <form action={saveDraft}>
            <input type="hidden" name="no" value={q.no} />
            {q.draft.ko?.dirty && <div style={{ ...small, color: '#9a6700', background: '#fffaeb', border: '1px solid #fedf89', borderRadius: 6, padding: '6px 8px', marginBottom: 8 }}>한국어를 고쳤지만 아직 고객용 메일에 반영하지 않았습니다 — «고친 내용 반영»을 누르세요.</div>}
            {q.draft.ko?.stale && !q.draft.ko?.dirty && <div style={{ ...small, color: '#9a6700', background: '#fffaeb', border: '1px solid #fedf89', borderRadius: 6, padding: '6px 8px', marginBottom: 8 }}>고객용 메일을 직접 고쳐 한국어본이 예전 내용입니다 — «고친 내용 반영»을 누르면 한국어로 다시 옮깁니다.</div>}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(320px, 100%), 1fr))', gap: 12 }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>한국어 <span style={{ ...small, fontWeight: 400 }}>— 여기서 고치세요 (고객에게는 안 나감)</span></div>
                <label><div style={small}>제목</div><input name="ko_subject" defaultValue={q.draft.ko?.subject ?? ''} style={input} /></label>
                <label style={{ display: 'block', marginTop: 8 }}><div style={small}>본문</div>
                  <textarea name="ko_body" defaultValue={q.draft.ko?.body ?? ''} rows={24} placeholder="«고친 내용 반영»을 누르면 고객용 메일이 한국어로 옮겨져 여기에 나옵니다." style={{ ...input, resize: 'vertical', lineHeight: 1.5 }} /></label>
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>고객에게 나가는 메일 <span style={{ ...small, fontWeight: 400 }}>({q.lang_name || q.lang} · 한국어를 반영하면 자동으로 바뀜)</span></div>
                <label><div style={small}>제목</div><input name="subject" defaultValue={q.draft.subject} style={{ ...input, background: '#f6f7f9' }} /></label>
                <label style={{ display: 'block', marginTop: 8 }}><div style={small}>본문 (서명은 자동으로 붙습니다 · PI {piNo}.pdf 첨부)</div>
                  <textarea name="body" defaultValue={q.draft.body} rows={24} style={{ ...input, background: '#f6f7f9', resize: 'vertical', lineHeight: 1.5, opacity: q.draft.ko?.dirty ? 0.55 : 1 }} /></label>
              </div>
            </div>
            <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 10, fontSize: 14 }}>
              <input type="checkbox" name="confirm" /> 한국어본으로 내용을 확인했고, 단가·납기·수량·받는 사람을 확인했습니다
            </label>
            <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
              <PendingButton name="mode" value="send" style={btnPrimary} busy="보내는 중…">고객에게 보내기</PendingButton>
              <PendingButton name="mode" value="apply" style={btn} busy="AI가 다시 쓰는 중…">고친 내용 반영</PendingButton>
              <button type="submit" name="mode" value="save" style={btn}>초안만 저장</button>
            </div>
            <p style={{ ...small, marginTop: 8 }}>초안 작성: {kst(q.draft.at)} · 보내면 상태가 «회신 완료»로 바뀝니다.</p>
          </form>
        ) : (
          <p style={{ ...small, margin: 0 }}>위에서 견적을 넣고 «AI로 회신·PI 작성»을 누르면 초안이 여기에 나옵니다.</p>
        )}
        {q.sent && q.sent.length > 0 && (
          <div style={{ marginTop: 12 }}>
            <h3 style={{ fontSize: 13, margin: '0 0 4px', color: '#5b6372' }}>보낸 기록</h3>
            {q.sent.map(s => <div key={s.at} style={{ fontSize: 14 }}>✉ {kst(s.at)} · {s.to} · {s.subject} · {s.kind ? FOLLOW_KO[s.kind] : s.piNo}</div>)}
          </div>
        )}
      </section>

      {q.sent && q.sent.length > 0 && (
        <section id="followup" style={{ ...card, marginTop: 16, background: '#fff' }}>
          <h2 style={{ fontSize: 17, margin: '0 0 4px' }}>③ 자동 팔로업</h2>
        <Flash at="followup" ok={ok} e={e} m={m} />
          <p style={{ ...small, margin: '0 0 10px' }}>답이 없으면 회신 3일·7일 뒤, 유효기간 5일 전·만료 때 초안이 매일 아침 자동으로 만들어집니다. 고객이 답장하면 멈춥니다. 메일은 확인 후 직접 보내야 나갑니다.
            {q.followDone && q.followDone.length > 0 && <> 처리됨: {q.followDone.map(k => FOLLOW_KO[k]).join(' · ')}</>}</p>
          {q.followup ? (
            <form action={followAction}>
              <input type="hidden" name="no" value={q.no} />
              <div style={{ fontWeight: 600, marginBottom: 6 }}>{FOLLOW_KO[q.followup.kind]} <span style={{ ...small, fontWeight: 400 }}>· 초안 {kst(q.followup.at)}</span></div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(320px, 100%), 1fr))', gap: 12 }}>
                <div>
                  <div style={small}>한국어 (확인용 — 고객에게 안 나감)</div>
                  <div style={{ fontSize: 14, fontWeight: 600, margin: '4px 0' }}>{q.followup.ko.subject}</div>
                  <pre style={{ whiteSpace: 'pre-wrap', fontSize: 14, background: '#f6f7f9', padding: 10, borderRadius: 6, margin: 0, fontFamily: 'inherit', lineHeight: 1.5 }}>{q.followup.ko.body}</pre>
                </div>
                <div>
                  <label><div style={small}>제목 (고객용)</div><input name="fu_subject" defaultValue={q.followup.subject} style={input} /></label>
                  <label style={{ display: 'block', marginTop: 8 }}><div style={small}>본문 (서명 자동 · 앞 메일과 같은 대화로 묶임)</div>
                    <textarea name="fu_body" defaultValue={q.followup.body} rows={14} style={{ ...input, resize: 'vertical', lineHeight: 1.5 }} /></label>
                </div>
              </div>
              <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 10, fontSize: 14 }}><input type="checkbox" name="confirm" /> 한국어본으로 내용을 확인했습니다</label>
              <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                <PendingButton name="mode" value="send" style={btnPrimary} busy="보내는 중…">팔로업 보내기</PendingButton>
                <button type="submit" name="mode" value="save" style={btn}>고친 내용 저장</button>
                <button type="submit" name="mode" value="skip" style={btn}>이번엔 건너뛰기</button>
              </div>
            </form>
          ) : (
            <form action={followAction} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <input type="hidden" name="no" value={q.no} /><input type="hidden" name="mode" value="make" />
              <span style={small}>준비된 초안 없음. 지금 바로 만들기:</span>
              <select name="kind" defaultValue={ex?.state === 'expired' ? 'expired' : ex?.state === 'expiring' ? 'expiring' : q.followDone?.includes('nudge1') ? 'nudge2' : 'nudge1'} style={{ ...input, width: 'auto' }}>
                {(Object.keys(FOLLOW_KO) as (keyof typeof FOLLOW_KO)[]).map(k => <option key={k} value={k}>{FOLLOW_KO[k]}</option>)}
              </select>
              <PendingButton style={btn} busy="AI가 작성 중…">초안 만들기</PendingButton>
            </form>
          )}
        </section>
      )}

      {quote && quote.items.length > 0 && (
        <section id="ship" style={{ ...card, marginTop: 16, background: '#fff' }}>
          <h2 style={{ fontSize: 17, margin: '0 0 4px' }}>④ 선적 서류 (Commercial Invoice · Packing List)</h2>
        <Flash at="ship" ok={ok} e={e} m={m} />
          <p style={{ ...small, margin: '0 0 10px' }}>품목·단가·순중량은 견적에서 자동으로 들어갑니다. 포장 후 <b>박스 수·총중량·치수</b>만 넣으세요. HS 코드는 재질로 미리 채웠습니다 — 통관 대행사 기준과 다르면 고쳐 주세요.</p>
          <form action={saveShip}>
            <input type="hidden" name="no" value={q.no} />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(180px, 100%), 1fr))', gap: 10 }}>
              <label><div style={small}>박스 수</div><input name="cartons" defaultValue={ship?.cartons || ''} inputMode="numeric" style={input} /></label>
              <label><div style={small}>총중량 Gross (kg)</div><input name="grossKg" defaultValue={ship?.grossKg || ''} inputMode="decimal" style={input} /></label>
              <label><div style={small}>박스 치수 (예: 30x20x15 cm)</div><input name="dims" defaultValue={ship?.dims ?? ''} style={input} /></label>
              <label><div style={small}>출고일</div><input name="shipDate" type="date" defaultValue={ship?.shipDate ?? ''} style={input} /></label>
              <label><div style={small}>HS 코드</div><input name="hs" defaultValue={ship?.hs || hsGuess(quote)} style={input} /></label>
              <label><div style={small}>화인 (비우면 자동)</div><input name="marks" defaultValue={ship?.marks ?? ''} style={input} /></label>
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
              <button type="submit" style={btnPrimary}>저장</button>
              <a href={`/admin/inquiries/${q.no}/ship/ci`} target="_blank" rel="noreferrer" style={{ ...btn, textDecoration: 'none', color: '#1a1f2b' }}>Commercial Invoice PDF</a>
              <a href={`/admin/inquiries/${q.no}/ship/pl`} target="_blank" rel="noreferrer" style={{ ...btn, textDecoration: 'none', color: '#1a1f2b' }}>Packing List PDF</a>
            </div>
          </form>
        </section>
      )}
    </main>
  );
}

