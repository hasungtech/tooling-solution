import type { Metadata } from 'next';
import { SizesIndexView, sizesMetadata } from './Views';

// 규격 목록(영어) — 모든 규격 페이지로 가는 허브
export const metadata: Metadata = sizesMetadata('en');

export default function SizesIndex() {
  return <SizesIndexView lang="en" />;
}
