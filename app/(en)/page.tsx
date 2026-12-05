import type { Metadata } from 'next';
import SitePage from '@/components/SitePage';
import { metaFor } from '@/app/meta';

export const metadata: Metadata = metaFor('en');

/** 영어 — 수출 전용 사이트의 대표 언어이므로 루트를 쓴다 (나머지 17개 언어는 /<code>) */
export default function Home() {
  return <SitePage lang="en" />;
}
