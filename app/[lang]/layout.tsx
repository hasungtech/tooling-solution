// /de·/ja·/ar … 17개 언어의 루트 레이아웃 — 서버 HTML부터 <html lang·dir>이 그 언어
import { LANGS, type Lang } from '@/lib/i18n';
import { RootShell } from '../RootShell';
export { metadata, viewport } from '../RootShell';

export default async function LangLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  return <RootShell lang={(LANGS as readonly string[]).includes(lang) ? (lang as Lang) : 'en'}>{children}</RootShell>;
}
