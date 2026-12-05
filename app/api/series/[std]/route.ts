// 시리즈 전 품번 — 상세 화면이 열릴 때 그 시리즈만 받아 간다. 빌드 때 55개 고정 파일로 만든다 (품번이 늘면 다음 배포에 자동 반영).
import { CATALOG } from '@/lib/catalog/data';
import { SERIES } from '@/lib/catalog/series';

export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(SERIES).map(std => ({ std }));
}

/** [품번, D, 유효장, 전장, 생크, 날수, 배수, 오일홀, 형상, 비고, 확정치수] */
export async function GET(_req: Request, { params }: { params: Promise<{ std: string }> }) {
  const { std } = await params;
  const rows = CATALOG.filter(r => r.std === std).map(r => [
    r.no, r.id_mm, r.w_mm, r.l_mm, r.d_mm, r.flutes, r.xd, r.coolant ? 1 : 0, r.shape, r.note ?? '', r.verified ? 1 : 0,
  ]);
  if (!rows.length) return Response.json({ error: 'not found' }, { status: 404 });
  return Response.json({ std, rows });
}
