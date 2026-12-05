import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MATERIAL_SLUGS, MaterialView, codeOf, hubMetadata } from '@/app/(en)/guides/HubViews';
import { SUB_LANGS, type SubLang } from '../../../site';

export function generateStaticParams() {
  return SUB_LANGS.flatMap(lang => MATERIAL_SLUGS.map(code => ({ lang, code })));
}
export const dynamicParams = false;

type Props = { params: Promise<{ lang: SubLang; code: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, code } = await params;
  const c = codeOf(code);
  return c ? hubMetadata(lang, 'materials', c) : {};
}

export default async function Page({ params }: Props) {
  const { lang, code } = await params;
  const c = codeOf(code);
  if (!c) notFound();
  return <MaterialView lang={lang} code={c} />;
}
