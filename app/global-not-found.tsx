// 어느 루트 레이아웃에도 맞지 않는 주소의 404 (next.config experimental.globalNotFound) — 2026-11-30 언어별 루트 레이아웃 분리 후
// 길을 잃은 방문자를 규격표·가이드·주문 방법으로 돌려보낸다. 상태 코드는 404 그대로, 색인하지 않음.
import type { Metadata } from 'next';
import Link from 'next/link';
import './fonts.css';
import './globals.css';
import { hubT } from '@/lib/hub';
import { hubPath } from '@/lib/hubPaths';
import { ORDER_T } from '@/lib/orderI18n';
import { SIZES_LABEL, sizesHref } from '@/lib/specLabels';
import { Foot, Top } from './(en)/o-ring/Chrome';
import s from './legal.module.css';

export const metadata: Metadata = {
  title: 'Page not found | O-Ring Solution',
  robots: { index: false },
};

export function NotFoundBody() {
  const t = hubT('en');
  const links: [string, string][] = [
    ['/', 'Home — ask the AI engineer'],
    [sizesHref('en'), SIZES_LABEL.en],
    [hubPath('en', 'finder'), t.nav.finder],
    [hubPath('en', 'guides'), t.guides],
    [hubPath('en', 'compat'), t.compat.nav],
    [hubPath('en', 'order'), ORDER_T.en.nav],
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
