import type { Metadata, Viewport } from 'next';
import { Analytics } from '@vercel/analytics/next';
import FunnelBeacon from '@/components/FunnelBeacon';
import './fonts.css';
import './globals.css';
import type { Lang } from '@/lib/i18n';
import { LANGS } from '@/lib/i18n';
import { FONT_PRELOAD } from './fonts-preload';
import { LANG_META, SITE_URL, SITE_VERIFICATION } from './site';

// 루트 레이아웃(app/(en)/layout.tsx·app/[lang]/layout.tsx)이 함께 쓰는 metadata·viewport.
// 언어별 제목·설명·canonical·hreflang은 각 페이지에서 정의한다 (app/meta.ts).
// 여기에는 모든 페이지가 공유하는 기준값만 둔다. 대표 언어는 영어.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: LANG_META.en.title,
  description: LANG_META.en.description,
  // 검색엔진 소유 확인 태그 — Vercel 환경 변수 GOOGLE_SITE_VERIFICATION · BING_SITE_VERIFICATION (없으면 생략)
  verification: SITE_VERIFICATION,
};

// 반응형 필수 — 이게 없으면 모바일이 데스크톱 폭으로 렌더된 뒤 축소돼 사용 불가.
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

// 글꼴 — 저장소의 public/fonts/를 우리 도메인에서 서빙한다(app/fonts.css). 방문자 브라우저는 Google에 접속하지 않는다:
// EU 개인정보(IP 전송) 문제가 없고, Google이 막힌 중국에서도 첫 화면이 지연되지 않는다. (2026-10-28)
// 빌드도 Google에 의존하지 않는다 — next/font/google은 Google 응답이 가끔 달라지면 빌드가 깨져서
// 파일을 저장소에 두는 방식으로 바꿨다 (scripts/fetch-fonts.mjs로 다시 받을 수 있다).
// 라틴(Barlow)·키릴·그리스·데바나가리(Noto Sans)·아랍·태국 문자는 문자 구간별 파일 — 그 문자가 화면에 있을 때만 받는다.
// 한·중·일 문자는 용량이 커서 기기에 이미 있는 글꼴을 쓴다 (globals.css --cjk).

// 첫 페인트 전에 <html lang·dir>을 주소에서 정한다 — 아랍어(/ar)가 왼쪽 정렬로 번쩍이지 않게.
// LangProvider가 같은 값을 다시 쓰므로 둘은 항상 일치한다.
const LANG_BOOT = `(function(){var m={${LANGS.map(l => `"${l}":["${LANG_META[l].htmlLang}","${LANG_META[l].dir}"]`).join(',')}};` +
  `var s=location.pathname.split("/")[1];var v=m[s]||m.en;document.documentElement.lang=v[0];document.documentElement.dir=v[1];})();`;

/**
 * 모든 페이지 공통 <html> 틀. 루트 레이아웃은 두 개 — app/(en)/layout.tsx(영어·관리자)와 app/[lang]/layout.tsx(그 밖 17개 언어).
 * 서버 HTML의 <html lang·dir>이 처음부터 그 언어라서 검색엔진이 언어를 바로 안다 (2026-11-30 — 전에는 모든 언어가 lang="en").
 */
export function RootShell({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  const m = LANG_META[lang] ?? LANG_META.en;
  return (
    <html lang={m.htmlLang} dir={m.dir}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: LANG_BOOT }} />
        {/* 첫 화면 글꼴(본문·제목·로고)만 미리 받는다 — 나머지 문자 구간은 필요할 때 */}
        {FONT_PRELOAD.map(href => (
          <link key={href} rel="preload" href={href} as="font" type="font/woff2" crossOrigin="anonymous" />
        ))}
      </head>
      <body>
        {children}
        {/* 방문 통계 — 쿠키를 쓰지 않는 Vercel Web Analytics (Vercel 대시보드 › Analytics에서 Enable 1회) */}
        <Analytics />
        {/* 방문 → 견적 문의 깔때기 (숫자만) */}
        <FunnelBeacon />
      </body>
    </html>
  );
}
