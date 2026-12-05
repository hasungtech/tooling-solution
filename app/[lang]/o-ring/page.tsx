import type { Metadata } from 'next';
import { SizesIndexView, sizesMetadata } from '@/app/(en)/o-ring/Views';
import { SUB_LANGS, type SubLang } from '../../site';

// 규격 목록 — 17개 하위 언어 (언어 목록은 상위 app/[lang]의 generateStaticParams)
export function generateStaticParams() {
  return SUB_LANGS.map(lang => ({ lang }));
}

type Props = { params: Promise<{ lang: SubLang }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return sizesMetadata((await params).lang);
}

export default async function LangSizesIndex({ params }: Props) {
  return <SizesIndexView lang={(await params).lang} />;
}
