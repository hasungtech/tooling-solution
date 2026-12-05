import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CHART_STDS, chartSlug, chartStdOf } from '@/lib/specPage';
import { ChartView, chartMetadata } from '../../Views';

// 규격별 치수표(영어) — AS568 · ISO 3601 · JIS B 2401
export function generateStaticParams() {
  return CHART_STDS.map(std => ({ std: chartSlug(std) }));
}
export const dynamicParams = false;

type Props = { params: Promise<{ std: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const std = chartStdOf((await params).std);
  return std ? chartMetadata(std, 'en') : {};
}

export default async function Page({ params }: Props) {
  const std = chartStdOf((await params).std);
  if (!std) notFound();
  return <ChartView std={std} lang="en" />;
}
