import type { Metadata } from 'next';
import { ConvertView, hubMetadata } from '@/app/(en)/guides/HubViews';
import { SUB_LANGS, type SubLang } from '../../../site';

export function generateStaticParams() {
  return SUB_LANGS.map(lang => ({ lang }));
}
export const dynamicParams = false;

type Props = { params: Promise<{ lang: SubLang }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return hubMetadata((await params).lang, 'convert');
}

export default async function Page({ params }: Props) {
  return <ConvertView lang={(await params).lang} />;
}
