import { FACTS } from '@/lib/facts';
import { glueTail } from '@/lib/glueTail';
import { FAQ_T } from '@/lib/faqI18n';
import type { Lang } from '@/lib/i18n';
import { MATERIALS } from '@/lib/catalog/materials';
import { LANG_META, urlFor } from '@/app/site';

/** 홈 자주 묻는 질문 + FAQPage 구조화 데이터 (서버에서 그린다 — 검색엔진·AI 검색이 본문으로 읽게) */
export default function HomeFaq({ lang }: { lang: Lang }) {
  const t = FAQ_T[lang];
  const items = t.items({
    moq: FACTS.moq,
    n: FACTS.materialCount,
    mats: MATERIALS.map(m => m.code).join(', '),
    inc: FACTS.incoterm,
    days: FACTS.defectDays,
  });
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': `${urlFor(lang)}#faq`,
    inLanguage: LANG_META[lang].htmlLang,
    mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  };
  return (
    <section id="faq" style={{ padding: '24px 0 72px' }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
      <div style={{ maxWidth: 880, margin: '0 auto', padding: '0 clamp(20px,5vw,64px)' }}>
        <h2 style={{ fontSize: 'clamp(26px,3vw,36px)', textAlign: 'center', margin: '0 0 6px', wordBreak: 'keep-all' }}>{t.title}</h2>
        <p style={{ textAlign: 'center', margin: '0 0 22px', color: 'color-mix(in srgb, var(--color-text) 68%, transparent)' }}>{t.sub}</p>
        <div style={{ borderTop: '1px solid var(--color-divider)' }}>
          {items.map(([q, a]) => (
            <details key={q} style={{ borderBottom: '1px solid var(--color-divider)', padding: '14px 4px' }}>
              <summary style={{ cursor: 'pointer', fontWeight: 600, fontSize: 17, listStylePosition: 'outside' }}>{q}</summary>
              <p style={{ margin: '10px 0 2px', lineHeight: 1.6, color: 'color-mix(in srgb, var(--color-text) 80%, transparent)', wordBreak: 'keep-all' }}>{glueTail(a)}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
