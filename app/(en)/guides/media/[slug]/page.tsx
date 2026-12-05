import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MEDIA_SLUGS, mediaKeyOf } from '@/lib/hubPaths';
import { MediaView, hubMetadata } from '../../HubViews';

export function generateStaticParams() {
  return MEDIA_SLUGS.map(slug => ({ slug }));
}
export const dynamicParams = false;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const k = mediaKeyOf((await params).slug);
  return k ? hubMetadata('en', 'media', k) : {};
}

export default async function Page({ params }: Props) {
  const k = mediaKeyOf((await params).slug);
  if (!k) notFound();
  return <MediaView lang="en" k={k} />;
}
