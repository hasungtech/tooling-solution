import type { Metadata } from 'next';
import { VS_PAIRS, vsSlug } from '@/lib/hubPaths';
import { VsView, hubMetadata } from '@/app/(en)/guides/HubViews';
import { SUB_LANGS, type SubLang } from '../../../../site';

export function generateStaticParams() {
  return SUB_LANGS.flatMap(lang => VS_PAIRS.map(p => ({ lang, pair: vsSlug(p) })));
}
export const dynamicParams = false;

type Props = { params: Promise<{ lang: SubLang; pair: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, pair } = await params;
  return hubMetadata(lang, 'vs', pair);
}

export default async function Page({ params }: Props) {
  const { lang, pair } = await params;
  return <VsView lang={lang} slug={pair} />;
}
