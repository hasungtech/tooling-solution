// 백오피스 — 새 PI 직접 만들기 (/admin/inquiries/new)
// 사이트 문의가 아닌 주문(메일·전화·메신저로 받은 것)을 글로 붙여 넣으면 AI가 구매자·품목·단가를 채운 건을 만들고,
// 그 건의 상세 화면에서 확인 → PI 미리보기 → (원하면) 회신 메일까지 같은 흐름으로 처리한다.
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { randomInt } from 'node:crypto';
import { isAdmin } from '@/lib/adminAuth';
import { countryKo } from '@/lib/geo';
import { getLastRates, saveInquiry, type Inquiry } from '@/lib/inquiries';
import { piFromText, type PiFromText } from '@/lib/piFromText';
import { AdminNav, btn, btnPrimary, card, input, page, small } from '../../ui';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;
export const metadata: Metadata = { title: '새 PI 만들기 | Tooling Solution', robots: { index: false, follow: false } };

const ROWS = 8;

/** OR-YYYYMMDD-M + 3자 → PI 번호는 PI-YYYYMMDD-M…  (M = 직접 작성, 사이트 문의 번호와 겹치지 않음) */
function manualNo(now: Date): string {
  const kst = new Date(now.getTime() + 9 * 3600_000);
  const pad = (n: number) => String(n).padStart(2, '0');
  const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let tail = 'M';
  for (let i = 0; i < 3; i++) tail += ALPHA[randomInt(ALPHA.length)];
  return `OR-${kst.getUTCFullYear()}${pad(kst.getUTCMonth() + 1)}${pad(kst.getUTCDate())}-${tail}`;
}

async function create(f: FormData) {
  'use server';
  if (!(await isAdmin())) redirect('/admin/usage?next=inquiries');
  const text = f.get('blank') ? '' : String(f.get('text') ?? '').trim();
  let r: PiFromText | null = null;
  if (text) {
    try {
      r = await piFromText(text, ROWS);
    } catch (e) {
      redirect(`/admin/inquiries/new?e=${encodeURIComponent((e as Error).message.slice(0, 120))}`);
    }
  }
  const now = new Date();
  const no = manualNo(now);
  const b = r?.buyer;
  const usdRate = (await getLastRates()).USD;
  const inq: Inquiry = {
    no, ts: now.toISOString(), manual: true,
    lang: r?.lang ?? 'en',
    lang_name: ['직접 작성', b?.country ? countryKo(b.country) : ''].filter(Boolean).join(' · '),
    country: b?.country ?? '',
    form: { company: b?.company ?? '', name: b?.name ?? '', email: b?.email ?? '', phone: b?.phone ?? '', pref: 'email', address: b?.address ?? '' },
    context: { query: text.slice(0, 4000), why: '', draft: '', thread: '' },
    files: [],
    status: 'drafting', updatedAt: now.toISOString(),
    quote: { items: r?.items ?? [], leadTime: r?.leadTime ?? '', note: r?.note ?? '', validDays: r?.validDays ?? 30, ...(r?.incoterm ? { incoterm: r.incoterm } : {}), currency: 'USD', base: 'KRW', ...(usdRate ? { rate: usdRate } : {}) },
  };
  await saveInquiry(inq);
  const w = (r?.warnings ?? []).join(' · ').slice(0, 600);
  redirect(`/admin/inquiries/${no}?ok=${text ? 'filled' : 'quote'}${w ? `&w=${encodeURIComponent(w)}` : ''}#quote`);
}

export default async function NewPiPage({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  if (!(await isAdmin())) redirect('/admin/usage?next=inquiries');
  const { e } = await searchParams;
  return (
    <main style={page}>
      <AdminNav at="inquiries" />
      <p style={{ margin: '0 0 8px' }}><Link href="/admin/inquiries" style={{ color: '#1a56db' }}>← 문의 목록</Link></p>
      <h1 style={{ fontSize: 22, margin: '0 0 6px' }}>새 PI 만들기 (직접 작성)</h1>
      <p style={{ ...small, margin: '0 0 14px' }}>메일·전화·메신저로 받은 주문처럼 사이트 문의가 아닌 건에 씁니다. 글을 붙여 넣으면 AI가 <b>구매자 · 품목 · 수량 · 단가 · 납기</b>를 채운 건을 만들고, 다음 화면에서 확인·수정 → PI 미리보기 → 회신 메일까지 사이트 문의와 같은 순서로 처리합니다.</p>
      {e && <div style={{ ...card, background: '#fef3f2', borderColor: '#fda29b', color: '#b42318', marginBottom: 12 }}>AI가 글을 읽지 못했습니다 — {e}</div>}
      <form action={create} style={{ ...card, background: '#fff' }}>
        <label><div style={small}>주문·견적 내용 (고객 메일을 통째로 붙여 넣어도 됩니다)</div>
          <textarea name="text" rows={12} style={{ ...input, resize: 'vertical', lineHeight: 1.5 }}
            placeholder={'예)\nABC Seals Ltd. / John Lee / john@abcseals.com\n123 Main St, Houston, TX, USA\nAS568-259 FKM 75 검정 100개 개당 1.85불\nAS568-152 NBR 200개 0.42불\nDHL 운송비 45불, 납기 결제 후 2~3주'} /></label>
        <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <button type="submit" style={btnPrimary}>글 읽고 PI 만들기</button>
          <button type="submit" name="blank" value="1" style={btn}>빈 PI로 시작</button>
          <span style={small}>글에 없는 숫자는 채우지 않고 «확인할 것»으로 알려 줍니다. 20~30초 걸릴 수 있습니다.</span>
        </div>
      </form>
    </main>
  );
}
