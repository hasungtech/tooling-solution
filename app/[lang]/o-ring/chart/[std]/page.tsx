import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CHART_STDS, chartSlug, chartStdOf } from '@/lib/specPage';
import { ChartView, chartMetadata } from '@/app/(en)/o-ring/Views';
import { SUB_LANGS, type SubLang } from '@/app/site';

// 규격별 치수표 — 17개 하위 언어
export function generateStaticParams() {
  return SUB_LANGS.flatMap(lang => CHART_STDS.map(std => ({ lang, std: chartSlug(std) })));
}
export const dynamicParams = false;

type Props = { params: Promise<{ lang: SubLang; std: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await params;
  const std = chartStdOf(p.std);
  return std ? chartMetadata(std, p.lang) : {};
}

export default async function Page({ params }: Props) {
  const p = await params;
  const std = chartStdOf(p.std);
  if (!std) notFound();
  return <ChartView std={std} lang={p.lang} />;
}
