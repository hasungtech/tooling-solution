// 어느 루트 레이아웃에도 맞지 않는 주소의 404 (next.config experimental.globalNotFound) — 2026-11-30 언어별 루트 레이아웃 분리 후
// 길을 잃은 방문자를 홈의 AI 문의창으로 돌려보낸다. 상태 코드는 404 그대로, 색인하지 않음.
import type { Metadata } from 'next';
import Link from 'next/link';
import './fonts.css';
import './globals.css';
import { Foot, Top } from '@/components/PageChrome';
import s from './legal.module.css';

export const metadata: Metadata = {
  title: 'Page not found | Tooling Solution',
  robots: { index: false },
};

export function NotFoundBody() {
  const links: [string, string][] = [
    ['/', 'Home — ask the AI engineer'],
    ['/#find', 'Products — drills, end mills, reamers'],
    ['/site-map', 'Site map'],
  ];
  return (
    <>
      <Top lang="en" />
      <main className={s.wrap}>
        <h1 className={s.title}>Page not found</h1>
        <p className={s.p}>This address does not exist. Try one of these:</p>
        <ul>{links.map(([href, label]) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul>
      </main>
      <Foot lang="en" />
    </>
  );
}

export default function GlobalNotFound() {
  return (
    <html lang="en" dir="ltr">
      <body><NotFoundBody /></body>
    </html>
  );
}
