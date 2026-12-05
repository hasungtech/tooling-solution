// /llms-full.txt — AI 검색용 전체 참고서: 시리즈·피삭재 그룹·절삭속도 범위·공구 손상 유형. 가격·납기는 넣지 않는다.

import { CATALOG_COUNT } from '@/lib/catalog/data';
import { FAILURE_MODES } from '@/lib/catalog/materials';
import { CUT_TABLE } from '@/lib/calc';
import { FACTS } from '@/lib/facts';
import { SITE_URL } from '../site';

export const dynamic = 'force-static';

const GROUP_EN: [string, string][] = [
  ['P', 'Steel — carbon and alloy steel (C45, 4140, S45C, SCM440) up to about HRC 35'],
  ['M', 'Stainless steel (304, 316, 420) — work-hardens, built-up edge; use sharp edges and through-coolant'],
  ['K', 'Cast iron (grey, ductile) — short chips, abrasive wear'],
  ['N', 'Non-ferrous — aluminium (6061, 7075, ADC12), copper and brass; high-helix, polished flutes, high speed'],
  ['S', 'Heat-resistant alloys and titanium (Inconel 718, Ti-6Al-4V) — heat concentrates in the tool; low speed, rigid set-up'],
  ['H', 'Hardened steel HRC 45–65 (D2, H13, SKD11, SKD61) — edge strength first; light depth of cut'],
];

export function GET() {
  const fam = { D: 'Drill', E: 'End mill', R: 'Reamer' } as const;
  const cut = (['D', 'E', 'R'] as const).map(f =>
    `- ${fam[f]}: ` + (['P', 'M', 'K', 'N', 'S', 'H'] as const).map(g => `${g} ${CUT_TABLE[f][g].vc[0]}–${CUT_TABLE[f][g].vc[2]} m/min`).join(' · ')).join('\n');
  const body = `# ${FACTS.brand} — full reference

${FACTS.brand} (${SITE_URL}) supplies solid carbide drills, end mills, reamers, taps and rotary burrs made in Korea, from ${FACTS.moq} piece. Catalog: ${CATALOG_COUNT} standard part numbers plus custom tools to drawing. Price and lead time are given only by an engineer.

## Workpiece groups (ISO 513)
${GROUP_EN.map(([g, d]) => `- ${g}: ${d}`).join('\n')}

## Starting cutting speed ranges (coated carbide, general guidance)
${cut}
Cutting data from the AI are starting values; adjust ±20 % after a test cut for machine rigidity, overhang and coolant.

## Tool failure modes (symptom → cause → fix)
${FAILURE_MODES.map(f => `- ${f.en.name}: cause — ${f.en.cause}; fix — ${f.en.fix}`).join('\n')}

## Ordering
Send part number or tool type + diameter + depth, workpiece material and quantity. Payment by invoice + bank transfer (T/T); ${FACTS.incoterm} by default. Defects replaced free within ${FACTS.defectDays} days of receipt; custom tools cannot be returned.
`;
  return new Response(body, { headers: { 'content-type': 'text/markdown; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
}
