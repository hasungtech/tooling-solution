import type { Metadata } from 'next';
import GuidePage from '@/components/GuidePage';
import { GUIDE } from '@/lib/guide';

export const metadata: Metadata = {
  title: `${GUIDE.en.title} — Tooling Solution`,
  description: 'How to order solid carbide tools from Tooling Solution: steps, minimum order, payment, delivery terms, returns, and a glossary of every abbreviation used in the catalog.',
  alternates: { canonical: '/guide', languages: { en: '/guide', ko: '/ko/guide', ja: '/ja/guide', 'zh-Hans': '/zh/guide' } },
};
export default function Page() { return <GuidePage lang="en" />; }
