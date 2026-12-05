import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MATERIAL_SLUGS, MaterialView, codeOf, hubMetadata } from '../../guides/HubViews';

export function generateStaticParams() {
  return MATERIAL_SLUGS.map(code => ({ code }));
}
export const dynamicParams = false;

type Props = { params: Promise<{ code: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const code = codeOf((await params).code);
  return code ? hubMetadata('en', 'materials', code) : {};
}

export default async function Page({ params }: Props) {
  const code = codeOf((await params).code);
  if (!code) notFound();
  return <MaterialView lang="en" code={code} />;
}
