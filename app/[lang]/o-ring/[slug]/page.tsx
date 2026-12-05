import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { bySlug } from '@/lib/specPage';
import { SpecPageView, specMetadata } from '@/app/(en)/o-ring/Views';
import { SUB_LANGS, type SubLang } from '../../../site';

const isSub = (l: string): l is SubLang => (SUB_LANGS as readonly string[]).includes(l);

// 하위 언어 규격 페이지 (17개 언어 × 1,087개) — 빌드 때 만들지 않고 첫 방문 때 만들어 캐시한다(빌드 시간·용량 절약).
// 언어는 상위 app/[lang]이 17개로 제한, 규격은 카탈로그에 없으면 404.
export function generateStaticParams() {
  return [];
}
export const dynamicParams = true;
export const revalidate = false;

type Props = { params: Promise<{ lang: SubLang; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params;
  const rec = bySlug(slug);
  return rec && isSub(lang) ? specMetadata(rec, lang) : {};
}

export default async function LangSpecPage({ params }: Props) {
  const { lang, slug } = await params;
  const rec = bySlug(slug);
  if (!rec || !isSub(lang)) notFound();
  return <SpecPageView rec={rec} lang={lang} />;
}
