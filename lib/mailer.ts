// 견적 접수 알림 메일 — 사이트가 회사 Gmail(SMTP)로 직접 보낸다 (2026-11-27: 구글 시트 접수 중단).
// 설정(Vercel 환경 변수): SMTP_USER(보내는 Gmail 주소) · SMTP_PASS(Gmail «앱 비밀번호» 16자) · NOTIFY_TO(받는 주소, 쉼표로 여러 명)
// 선택: SMTP_HOST(기본 smtp.gmail.com) · SMTP_PORT(기본 465)
import { SITE_URL } from '@/app/site';
import { FACTS } from './facts';
import nodemailer from 'nodemailer';

export interface MailFile { filename: string; url?: string; content?: Buffer; contentType?: string }

export const mailConfigured = (): boolean => !!(process.env.SMTP_USER && process.env.SMTP_PASS && process.env.NOTIFY_TO);

/** 회사 메일 서명 (영문) — docs/이메일_서명.html 과 같은 모양 */
export const SIGNATURE_HTML = `<table cellpadding="0" cellspacing="0" border="0" style="font-family:Arial,sans-serif;font-size:13px;line-height:1.5;color:#1d1f20;border-collapse:collapse;margin-top:18px">
<tr><td style="padding:0 0 8px 0"><a href="${SITE_URL}" style="text-decoration:none"><img src="${SITE_URL}/brand/ts-logo.png" width="200" height="25" alt="Tooling Solution" style="display:block;border:0"></a></td></tr>
<tr><td style="padding:0;border-top:2px solid #1d1f20"></td></tr>
<tr><td style="padding:10px 0 0 0"><span style="font-size:15px;font-weight:bold">Sihyung Song</span><span style="color:#5d5d60"> · CEO</span><br>
<span style="color:#39393b">Tooling Solution · Grit Corporation, Korea</span><br>
${FACTS.email ? `<a href="mailto:${FACTS.email}" style="color:#1d1f20;text-decoration:none">${FACTS.email}</a><span style="color:#d4d4d7"> | </span>` : ''}<a href="${SITE_URL}" style="color:#8a5a00;text-decoration:none">${SITE_URL.replace(/^https?:\/\//, '')}</a><br>
<span style="color:#5d5d60;font-size:12px">Building B, 28, Jori 2-gil, Geumjeong-gu, Busan, Republic of Korea</span><br>
<span style="color:#8a5a00;font-size:12px">Solid carbide drills · end mills · reamers — from 1 piece · Made in Korea</span></td></tr></table>`;
export const SIGNATURE_TEXT = `\n\n--\nSihyung Song · CEO\nTooling Solution · Grit Corporation, Korea\n${FACTS.email ? FACTS.email + ' | ' : ''}${SITE_URL}\nBuilding B, 28, Jori 2-gil, Geumjeong-gu, Busan, Republic of Korea`;

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** 고객에게 회신 — 회사 Gmail에서 보내고(보낸편지함에 남음), 서명·PI를 붙인다 */
export async function sendCustomerMail(opts: { to: string; subject: string; body: string; files?: MailFile[]; inReplyTo?: string }): Promise<{ ok: boolean; error?: string; messageId?: string }> {
  if (!(process.env.SMTP_USER && process.env.SMTP_PASS)) return { ok: false, error: 'not_configured' };
  const port = Number(process.env.SMTP_PORT) || 465;
  const tx = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com', port, secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }, connectionTimeout: 10_000, socketTimeout: 30_000,
  });
  try {
    const info = await tx.sendMail({
      from: { name: 'Tooling Solution', address: process.env.SMTP_USER! },
      ...(opts.inReplyTo ? { inReplyTo: opts.inReplyTo, references: [opts.inReplyTo] } : {}),
      to: opts.to,
      subject: opts.subject,
      text: opts.body + SIGNATURE_TEXT,
      html: `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:#1d1f20">${esc(opts.body).replace(/\n/g, '<br>')}</div>${SIGNATURE_HTML}`,
      attachments: (opts.files ?? []).map(f => ({ filename: f.filename, content: f.content, contentType: f.contentType })),
    });
    return { ok: true, messageId: info.messageId };
  } catch (err) {
    console.error('[mailer] customer send failed', (err as Error).message);
    return { ok: false, error: (err as Error).message.slice(0, 200) };
  }
}

/** 담당자 알림 메일. 성공하면 Message-ID(같은 대화로 묶을 때 씀), 실패하면 false */
export async function sendTicketMail(opts: { subject: string; text: string; replyTo?: string; files?: MailFile[]; inReplyTo?: string }): Promise<string | false> {
  if (!mailConfigured()) return false;
  const port = Number(process.env.SMTP_PORT) || 465;
  const tx = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    connectionTimeout: 10_000,
    socketTimeout: 30_000,
  });
  try {
    const info = await tx.sendMail({
      from: { name: 'Tooling Solution 접수', address: process.env.SMTP_USER! },
      ...(opts.inReplyTo ? { inReplyTo: opts.inReplyTo, references: [opts.inReplyTo] } : {}),
      to: process.env.NOTIFY_TO,
      replyTo: opts.replyTo || undefined, // 이 메일에 답장하면 고객에게 바로 간다
      subject: opts.subject,
      text: opts.text,
      attachments: (opts.files ?? []).map(f =>
        f.content ? { filename: f.filename, content: f.content, contentType: f.contentType } : { filename: f.filename, path: f.url, contentType: f.contentType }
      ),
    });
    return info.messageId || 'sent';
  } catch (err) {
    console.error('[mailer] send failed', (err as Error).message);
    return false;
  }
}
