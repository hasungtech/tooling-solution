// 운영자(백오피스) 인증 — /admin 아래 모든 화면·내려받기가 같은 쿠키를 쓴다.
// 비밀번호: Vercel 환경 변수 DASHBOARD_KEY. 로그인 화면은 /admin/usage (30일 유지).
import { createHash, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

export const ADMIN_COOKIE = 'ors_dash';
export const adminToken = (key: string) => createHash('sha256').update(`ors-dash|${key.trim()}`).digest('hex');

export function tokenOk(cookie: string | undefined): boolean {
  const key = process.env.DASHBOARD_KEY;
  if (!key || !cookie) return false;
  const a = Buffer.from(cookie);
  const b = Buffer.from(adminToken(key));
  return a.length === b.length && timingSafeEqual(a, b);
}

/** 서버 컴포넌트·서버 액션에서 */
export async function isAdmin(): Promise<boolean> {
  return tokenOk((await cookies()).get(ADMIN_COOKIE)?.value);
}

/** 라우트 핸들러에서 (Request 쿠키) */
export function isAdminRequest(req: Request): boolean {
  const raw = req.headers.get('cookie') ?? '';
  const m = raw.split(/;\s*/).find(c => c.startsWith(`${ADMIN_COOKIE}=`));
  return tokenOk(m ? decodeURIComponent(m.slice(ADMIN_COOKIE.length + 1)) : undefined);
}
