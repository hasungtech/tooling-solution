import type { Metadata } from 'next';
import { GcalcView, hubMetadata } from '@/app/(en)/guides/HubViews';
import { SUB_LANGS, type SubLang } from '../../../site';

export function generateStaticParams() {
  return SUB_LANGS.map(lang => ({ lang }));
}
export const dynamicParams = false;

type Props = { params: Promise<{ lang: SubLang }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return hubMetadata((await params).lang, 'gcalc');
}

export default async function Page({ params }: Props) {
  return <GcalcView lang={(await params).lang} />;
}
