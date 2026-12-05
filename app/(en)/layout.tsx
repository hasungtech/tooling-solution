// 영어(주소 맨 앞에 언어 없음)·관리자 화면의 루트 레이아웃 — <html lang="en">
import { RootShell } from '../RootShell';
export { metadata, viewport } from '../RootShell';

export default function EnLayout({ children }: { children: React.ReactNode }) {
  return <RootShell lang="en">{children}</RootShell>;
}
