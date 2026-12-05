// 시리즈 목록 — 상세 화면(ProductViewer)의 시리즈 이동 메뉴용. 빌드 때 고정 파일로 만든다.
import { CATALOG } from '@/lib/catalog/data';
import { SERIES, SERIES_EN } from '@/lib/catalog/series';

export const dynamic = 'force-static';

export function GET() {
  const count: Record<string, number> = {};
  for (const r of CATALOG) count[r.std] = (count[r.std] ?? 0) + 1;
  const list = Object.entries(SERIES).map(([std, s]) => ({
    std, family: std[2], name: s.name, use: s.use, groups: s.groups, en: SERIES_EN[std] ?? '', count: count[std] ?? 0,
  })).sort((a, b) => 'DERT'.indexOf(a.family) - 'DERT'.indexOf(b.family));
  return Response.json({ total: CATALOG.length, series: list });
}
