import type { Metadata } from 'next';
import SitePage from '@/components/SitePage';
import { metaFor } from '../meta';
import { SUB_LANGS, type SubLang } from '../site';

/** /zh · /ja · /de … 17개 하위 언어만 생성하고, 그 외 경로는 404 (임의 경로가 색인되지 않게) */
export function generateStaticParams() {
  return SUB_LANGS.map(lang => ({ lang }));
}
export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: SubLang }>;
}): Promise<Metadata> {
  const { lang } = await params;
  return metaFor(lang);
}

export default async function LangHome({ params }: { params: Promise<{ lang: SubLang }> }) {
  const { lang } = await params;
  return <SitePage lang={lang} />;
}
