import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MEDIA_SLUGS, mediaKeyOf } from '@/lib/hubPaths';
import { MediaView, hubMetadata } from '@/app/(en)/guides/HubViews';
import { SUB_LANGS, type SubLang } from '../../../../site';

export function generateStaticParams() {
  return SUB_LANGS.flatMap(lang => MEDIA_SLUGS.map(slug => ({ lang, slug })));
}
export const dynamicParams = false;

type Props = { params: Promise<{ lang: SubLang; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params;
  const k = mediaKeyOf(slug);
  return k ? hubMetadata(lang, 'media', k) : {};
}

export default async function Page({ params }: Props) {
  const { lang, slug } = await params;
  const k = mediaKeyOf(slug);
  if (!k) notFound();
  return <MediaView lang={lang} k={k} />;
}
