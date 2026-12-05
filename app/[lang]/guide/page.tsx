import type { Metadata } from 'next';
import GuidePage from '@/components/GuidePage';
import { GUIDE, type GuideLang } from '@/lib/guide';
import { SUB_LANGS, type SubLang } from '../../site';

export function generateStaticParams() { return SUB_LANGS.map(lang => ({ lang })); }
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ lang: SubLang }> }): Promise<Metadata> {
  const { lang } = await params;
  const g = GUIDE[lang as GuideLang];
  return { title: `${g.title} — Tooling Solution`, description: g.lead, alternates: { canonical: `/${lang}/guide`, languages: { en: '/guide', ko: '/ko/guide', ja: '/ja/guide', 'zh-Hans': '/zh/guide' } } };
}
export default async function Page({ params }: { params: Promise<{ lang: SubLang }> }) {
  const { lang } = await params;
  return <GuidePage lang={lang as GuideLang} />;
}
