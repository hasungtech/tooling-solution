// 회사 메일함 읽기 (서버 전용) — 고객이 견적 메일에 답장하면 해당 문의 건에 자동으로 붙인다.
//
// · 접속: 고객 회신을 보내는 같은 Gmail 계정(SMTP_USER / SMTP_PASS 앱 비밀번호)으로 IMAP(imap.gmail.com:993) 읽기 전용
// · 짝 맞추기: ① 우리가 보낸 메일의 Message-ID에 대한 답장(In-Reply-To·References) ② 제목·본문의 PI/접수 번호
//              ③ 보낸 사람 주소가 견적을 보낸 고객 주소와 같음 (가장 최근 건)
// · 메일을 지우거나 읽음 표시하지 않는다. 같은 메일은 Message-ID로 한 번만 붙인다.
import type { CustomerReply, Inquiry } from './inquiries';

export interface InMail { id: string; at: string; from: string; subject: string; text: string; inReplyTo?: string; refs: string[] }

const norm = (s: string) => s.trim().toLowerCase();
const noRe = /\b(?:PI|OR|TS)-(\d{8}-[A-Z0-9]{4})\b/;

/** 메일 하나 → 문의 번호 (못 찾으면 null) */
export function matchInquiry(m: InMail, inqs: Inquiry[]): string | null {
  const ids = new Set([m.inReplyTo, ...m.refs].filter(Boolean).map(x => norm(x!)));
  if (ids.size) {
    const hit = inqs.find(q => q.sent?.some(s => s.messageId && ids.has(norm(s.messageId))));
    if (hit) return hit.no;
  }
  const n = (m.subject.match(noRe) ?? m.text.slice(0, 3000).match(noRe))?.[1];
  if (n) { const hit = inqs.find(q => q.no === `TS-${n}` || q.no === `OR-${n}`); if (hit) return hit.no; }
  const from = norm(m.from);
  const byFrom = inqs.filter(q => q.sent?.length && norm(q.form.email) === from)
    .sort((a, b) => Date.parse(b.sent!.at(-1)!.at) - Date.parse(a.sent!.at(-1)!.at));
  return byFrom[0]?.no ?? null;
}

/** 인용된 앞 메일을 잘라 고객이 새로 쓴 부분만 */
export function stripQuoted(text: string): string {
  const out: string[] = [];
  for (const line of text.replace(/\r/g, '').split('\n')) {
    if (/^\s*>/.test(line)) break;
    if (/^\s*(On .+wrote:|Am .+schrieb.*:|Le .+a écrit\s*:|El .+escribió:|Il .+ha scritto:|-{2,}\s*Original Message|_{5,}|From: .+)$/i.test(line)) break;
    if (/^\s*\d{4}[.\-/년].*(작성|wrote)/.test(line)) break;
    out.push(line);
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, 4000);
}

/** 이미 붙은 메일인지 */
export const hasReply = (q: Inquiry, id: string) => (q.replies ?? []).some(r => r.id === id);

export const toReply = (m: InMail): CustomerReply => ({ id: m.id, at: m.at, from: m.from, subject: m.subject.slice(0, 300), text: stripQuoted(m.text) });

export const inboxConfigured = () => !!(process.env.SMTP_USER && process.env.SMTP_PASS);

/** 최근 며칠 받은편지함 — 우리 주소에서 보낸 것은 뺀다 */
export async function fetchRecent(days = 3, max = 80): Promise<InMail[]> {
  if (!inboxConfigured()) return [];
  const { ImapFlow } = await import('imapflow');
  const { simpleParser } = await import('mailparser');
  const me = norm(process.env.SMTP_USER!);
  const client = new ImapFlow({
    host: process.env.IMAP_HOST || 'imap.gmail.com', port: 993, secure: true,
    auth: { user: process.env.SMTP_USER!, pass: process.env.SMTP_PASS! }, logger: false,
    socketTimeout: 30_000,
  });
  await client.connect();
  const out: InMail[] = [];
  try {
    const lock = await client.getMailboxLock('INBOX', { readOnly: true });
    try {
      const uids = (await client.search({ since: new Date(Date.now() - days * 86400_000) }, { uid: true })) || [];
      for (const uid of uids.slice(-max)) {
        const msg = await client.fetchOne(String(uid), { source: true }, { uid: true });
        if (!msg || !msg.source) continue;
        const p = await simpleParser(msg.source);
        const from = p.from?.value?.[0]?.address ?? '';
        if (!from || norm(from) === me) continue;
        const refs = Array.isArray(p.references) ? p.references : p.references ? [p.references] : [];
        out.push({
          id: p.messageId || `uid-${uid}`, at: (p.date ?? new Date()).toISOString(), from, subject: p.subject ?? '',
          text: p.text ?? '', inReplyTo: p.inReplyTo, refs,
        });
      }
    } finally { lock.release(); }
  } finally { await client.logout().catch(() => {}); }
  return out;
}
