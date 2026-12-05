import type { Lang } from '@/lib/i18n';
import { jsonLd } from '@/lib/seo';

/** 구조화 데이터 — 검색엔진·AI 검색이 회사·서비스를 정확히 읽게 한다 (</script> 주입 방지 위해 < 이스케이프) */
export default function JsonLd({ lang }: { lang: Lang }) {
  const json = JSON.stringify(jsonLd(lang)).replace(/</g, '\\u003c');
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
