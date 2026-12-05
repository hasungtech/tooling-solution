import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { bySlug, specPageRecords, specSlug } from '@/lib/specPage';
import { SpecPageView, specMetadata } from '../Views';

// 영어 규격 페이지 — 1,087개 전부 빌드 때 정적 생성. 다른 언어는 app/[lang]/o-ring/[slug].

export function generateStaticParams() {
  return specPageRecords().map(r => ({ slug: specSlug(r) }));
}
export const dynamicParams = false;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const rec = bySlug((await params).slug);
  return rec ? specMetadata(rec, 'en') : {};
}

export default async function SpecPage({ params }: Props) {
  const rec = bySlug((await params).slug);
  if (!rec) notFound();
  return <SpecPageView rec={rec} lang="en" />;
}
