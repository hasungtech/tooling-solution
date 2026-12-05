// notFound()로 끝난 페이지(없는 규격 번호 등)의 404 — 전체 404와 같은 안내 (app/global-not-found.tsx)
import { NotFoundBody } from '@/app/global-not-found';

export default function NotFound() {
  return <NotFoundBody />;
}
