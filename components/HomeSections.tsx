// 홈 본문 01~05 (공구 · 피삭재 · 견적 흐름 · 생산·품질 · 회사 소개) — 디자인 캔버스 그대로 (lib/home/sections.ts).
// 서버에서 HTML로 그린다 — 검색엔진·AI 검색이 본문으로 읽는다. 미공개 언어는 영어.
import { SECTIONS } from '@/lib/home/sections';
import type { Lang } from '@/lib/i18n';
import ProductViewer from './ProductViewer';

export default function HomeSections({ lang }: { lang: Lang }) {
  const html = SECTIONS[(lang in SECTIONS ? lang : 'en') as keyof typeof SECTIONS];
  return (
    <div className="ts-home" style={{ fontFamily: "'Noto Sans KR', var(--font-body)", color: '#39393B', background: '#fff', fontSize: 16.5 }}>
      <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
        <defs>
          <filter id="ts-rough" x="-5%" y="-20%" width="110%" height="140%">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={7} result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale={2.2} xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>
      <div dangerouslySetInnerHTML={{ __html: html }} />
      <ProductViewer lang={lang} />
    </div>
  );
}
