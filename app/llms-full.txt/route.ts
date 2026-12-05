// /llms-full.txt — /llms.txt의 긴 판. AI 검색이 페이지를 따로 열지 않고도 재질·매체 호환·홈 설계·주문 조건을 정확히 인용하게 한다 (GEO, 2026-11-30).
// 형식: https://llmstxt.org (llms-full.txt 관례). 영어.
// 내용은 전부 기존 데이터에서 만든다 — 재질·매체는 lib/hub/en·lib/catalog/materials, 홈 치수는 lib/calc grooveDesign,
// 주문 조건은 lib/orderI18n + lib/facts, 규격 수는 카탈로그. 가격·납기·재고·금형 정보는 넣지 않는다.

import { grooveDesign } from '@/lib/calc';
import { CATALOG_COUNT, COUNT_BY_STD } from '@/lib/catalog/data';
import { MEDIA_GUIDE } from '@/lib/catalog/materials';
import { FACTS } from '@/lib/facts';
import { fmt, hubT } from '@/lib/hub';
import { VS_PAIRS, hubPath, mediaPath, vsSlug, type MediaKey } from '@/lib/hubPaths';
import { ORDER_T } from '@/lib/orderI18n';
import { SITE_URL } from '../site';

export const dynamic = 'force-static';

const CS = [1.78, 2.62, 3.53, 5.33, 6.99];
const APPS = [['static_radial', 'Static radial'], ['face', 'Static axial (face)'], ['dynamic', 'Dynamic reciprocating']] as const;

export function GET() {
  const t = hubT('en');
  const M = t.materials;
  const o = ORDER_T.en;
  const v = {
    n: FACTS.materialCount, moq: FACTS.moq, count: CATALOG_COUNT.toLocaleString('en-US'), parent: FACTS.parent,
    incoterm: FACTS.incoterm, days: FACTS.defectDays, email: FACTS.email, start: FACTS.bizStart, end: FACTS.bizEnd,
  };
  const url = (p: string) => `${SITE_URL}${p}`;

  const materials = (Object.keys(M.items) as (keyof typeof M.items)[]).map(code => {
    const m = M.items[code];
    return [
      `### ${code} — ${m.name}`,
      `- Service temperature: ${m.temp}`,
      `- Summary: ${m.summary}`,
      `- Strengths: ${m.strengths.join('; ')}`,
      `- Limits: ${m.limits.join('; ')}`,
      `- Typical uses: ${m.uses.join('; ')}`,
      `- Page: ${url(hubPath('en', 'materials', code))}`,
    ].join('\n');
  }).join('\n\n');

  const media = MEDIA_GUIDE.map(g => {
    const k = g.media as MediaKey;
    const md = M.media[k];
    return `| ${md.label} | ${g.best.join(' > ')} | ${g.avoid.join(', ') || '—'} | ${md.note} | ${url(mediaPath('en', k))} |`;
  }).join('\n');

  const groove = CS.flatMap(cs => APPS.map(([app, label]) => {
    const r = grooveDesign(cs, app);
    return `| ${cs.toFixed(2)} | ${label} | ${r.depth_mm.toFixed(2)} | ${r.width_mm.toFixed(2)} | ${r.squeeze_pct} (${r.squeeze_range_pct[0]}–${r.squeeze_range_pct[1]}) | ${r.fill_pct} |`;
  })).join('\n');

  const stds = Object.entries(COUNT_BY_STD).map(([std, n]) => `- ${std}: ${n} sizes`).join('\n');
  const vs = VS_PAIRS.map(p => `- [${p[0]} vs ${p[1]} O-rings](${url(hubPath('en', 'vs', vsSlug(p)))})`).join('\n');

  const body = `# ${FACTS.brand} — full reference

> ${FACTS.brand} is an industrial O-ring manufacturer in Korea (an online channel of ${FACTS.parent}) serving buyers and engineers worldwide. All compounds (NBR to FFKM) made in-house, ${CATALOG_COUNT.toLocaleString('en-US')} standard sizes, orders from ${FACTS.moq} piece. Short version: ${url('/llms.txt')}

All compatibility and temperature information below is general guidance for elastomer compounds; confirm against actual operating conditions (concentration, temperature, pressure). Price, lead time and stock are not published — an engineer replies to each quote request.

## Standard sizes (${CATALOG_COUNT.toLocaleString('en-US')})
${stds}

Size chart: ${url('/o-ring')} · Size finder (measured ID × CS to the nearest standard size): ${url(hubPath('en', 'finder'))}

## Compounds
${materials}

## Which compound for which medium
Recommended compounds are listed in order of preference (first = first choice).

| Medium | Recommended | Avoid | Engineering note | Guide |
| --- | --- | --- | --- | --- |
${media}

Full chart: ${url(hubPath('en', 'compat'))}

## Material comparisons
${vs}

## Groove design guideline (ISO 3601-2 style, general)
Recommended gland depth and width per cross-section (mm), squeeze % (recommended, range) and gland fill %. Calculator: ${url(hubPath('en', 'gcalc'))} · Guide: ${url(hubPath('en', 'groove'))}

| CS (mm) | Application | Depth (mm) | Width (mm) | Squeeze % | Fill % |
| --- | --- | ---: | ---: | --- | ---: |
${groove}

## How to order
${fmt(o.lead, v)}

${o.steps.map(([h, p], i) => `${i + 1}. ${h} — ${fmt(p, v)}`).join('\n')}

Returns:
${o.returns.map(r => `- ${fmt(r, v)}`).join('\n')}

Contact: ${fmt(o.contact, v)} ${o.reply}
Ordering page: ${url(hubPath('en', 'order'))} · Quote: ${SITE_URL}
`;
  return new Response(body, { headers: { 'content-type': 'text/markdown; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
}
