import type { Metadata } from 'next';
import { VS_PAIRS, vsSlug } from '@/lib/hubPaths';
import { VsView, hubMetadata } from '../../HubViews';

export function generateStaticParams() {
  return VS_PAIRS.map(p => ({ pair: vsSlug(p) }));
}
export const dynamicParams = false;

type Props = { params: Promise<{ pair: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return hubMetadata('en', 'vs', (await params).pair);
}

export default async function Page({ params }: Props) {
  return <VsView lang="en" slug={(await params).pair} />;
}
