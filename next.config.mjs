/** @type {import('next').NextConfig} */

// 보안 응답 헤더 — 클릭재킹·MIME 스니핑 차단, CSP로 스크립트/스타일 출처 제한.
// CSP 참고: Next.js 인라인 부트스트랩 스크립트와 이 앱의 인라인 style 속성 때문에
// script/style-src에 'unsafe-inline'이 필요하다(외부 출처 스크립트는 여전히 차단).
// 글꼴은 public/fonts/에서 자체 서빙(2026-10-28) — 외부 글꼴 출처를 허용하지 않는다.
// 방문 통계(Vercel Web Analytics)도 같은 도메인의 /_vercel/insights 경로라 'self'로 충분하다.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  "img-src 'self' data: blob:",
  // 첨부 원본은 브라우저가 Vercel Blob에 직접 올린다 (lib/ticketApi.ts) — 빠지면 첨부가 있는 문의가 «보내는 중»에서 멈춘다 (2026-11-29 리허설)
  "connect-src 'self' https://vercel.com/api/blob/ https://*.blob.vercel-storage.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
];

// 언어 신호 — 서버 HTML의 <html lang>은 루트 레이아웃이 하나라 모든 언어에서 en으로 나가고 화면에서 스크립트가 바꾼다.
// Bing·Naver·Yandex가 읽는 Content-Language 응답 헤더로 언어판마다 바른 언어를 알린다 (2026-11-30, app/site.ts htmlLang과 같은 값).
const CONTENT_LANG = { zh: 'zh-CN', 'zh-tw': 'zh-TW', ja: 'ja', de: 'de', es: 'es', fr: 'fr', pt: 'pt-BR', ru: 'ru', ar: 'ar', hi: 'hi', id: 'id', vi: 'vi', th: 'th', tr: 'tr', it: 'it', pl: 'pl', ko: 'ko' };
const langHeaders = Object.entries(CONTENT_LANG).flatMap(([seg, code]) => [
  { source: `/${seg}`, headers: [{ key: 'Content-Language', value: code }] },
  { source: `/${seg}/:path*`, headers: [{ key: 'Content-Language', value: code }] },
]);

const nextConfig = {
  reactStrictMode: true,
  // 루트 레이아웃이 둘(app/(en)·app/[lang])이라 어디에도 맞지 않는 주소의 404는 app/global-not-found.tsx가 그린다 (2026-11-30)
  experimental: { globalNotFound: true },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      { source: '/:path*', headers: [{ key: 'Content-Language', value: 'en' }] },
      ...langHeaders, // 뒤에 오는 규칙이 같은 헤더를 덮어쓴다
      // 글꼴 파일 이름은 내용 해시(Google 파일명 + 버전 폴더)라 바뀌면 주소도 바뀐다 — 1년 캐시
      { source: '/fonts/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
    ];
  },
  // 대표 주소는 www.oringsolution.ai 하나 — .com으로 들어오면 같은 경로로 영구 이동(308).
  // 검색엔진이 두 도메인을 중복 사이트로 보지 않게 한다. (Vercel 도메인 설정에서도 같은 처리를 권장)
  async redirects() {
    // S 계열 옛 주소(2026-11-04~07: /o-ring/nok-s18) → /o-ring/s18 — 이미 알려진 주소가 끊기지 않게 영구 이동
    const sSeries = [
      { source: '/o-ring/nok-:no', destination: '/o-ring/:no', permanent: true },
      { source: '/:lang/o-ring/nok-:no', destination: '/:lang/o-ring/:no', permanent: true },
    ];
    return [...sSeries, ...['oringsolution.com', 'www.oringsolution.com'].map(host => ({
      source: '/:path*',
      has: [{ type: 'host', value: host }],
      destination: 'https://www.oringsolution.ai/:path*',
      permanent: true,
    }))];
  },
};

export default nextConfig;
