// /llms.txt — AI 검색(ChatGPT·Claude·Perplexity·Gemini 등)이 회사를 정확히 요약하도록 주는 안내문 (GEO).
// 형식: https://llmstxt.org — 마크다운. 가격·납기·재고·금형 정보는 넣지 않는다.
// 주력 시장은 한국을 제외한 세계 모든 국가 (2026-11-04) — 영어로 쓴다.

import { CATALOG_COUNT, COUNT_BY_STD } from '@/lib/catalog/data';
import { FACTS } from '@/lib/facts';
import { VS_PAIRS, vsSlug } from '@/lib/hubPaths';
import { LANGS } from '@/lib/i18n';
import { LANG_META, SITE_URL, urlFor } from '../site';

export const dynamic = 'force-static';

const MATERIALS_EN: [string, string][] = [
  ['NBR', 'about −30 to +100 °C; mineral oils and hydraulic fluids — the general-purpose first choice'],
  ['FKM', 'about −20 to +200 °C; fuels, high-temperature oils and many chemicals (not steam or ketones)'],
  ['VMQ (silicone)', 'about −55 to +200 °C; food and pharma, wide temperature range, mainly static sealing'],
  ['EPDM', 'about −50 to +150 °C; steam, hot water, glycol brake fluid, weathering (never mineral oil or fuel)'],
  ['HNBR', 'about −30 to +150 °C; tougher, more heat- and ozone-resistant than NBR; HFC refrigerants, rapid decompression'],
  ['FVMQ (fluorosilicone)', 'about −60 to +200 °C; low temperature together with fuel and oil resistance'],
  ['PTFE', 'about −200 to +260 °C; near-universal chemical resistance; used as back-up rings or encapsulated rings'],
  ['FFKM', 'up to about +320 °C depending on grade; semiconductor process gases, plasma, high vacuum'],
];

export function GET() {
  const stds = Object.entries(COUNT_BY_STD)
    .map(([std, n]) => `- ${std}: ${n} sizes`)
    .join('\n');
  const langs = LANGS.map(l => `- [${LANG_META[l].name}](${urlFor(l)})`).join('\n');
  const body = `# ${FACTS.brand}

> ${FACTS.brand} is an industrial O-ring manufacturer in Korea (an online channel of ${FACTS.parent}) serving buyers and engineers worldwide. Customers type a part number, size, drawing, photo or question; an AI quoting engineer confirms the standard size, compound and groove design, and a human engineer replies with price and lead time.

Full reference (compounds, media compatibility table, groove dimensions, ordering): ${SITE_URL}/llms-full.txt

## Key facts
- Markets: worldwide export (main market is every country outside Korea). Quotes and replies in the customer's language.
- Minimum order: ${FACTS.moq} piece. Payment: invoice + bank transfer (T/T). Delivery: ${FACTS.incoterm} Busan by default; FOB, CIF, DAP and other Incoterms quoted on request.
- Price, lead time and stock are never stated by the AI — an engineer replies to each quote request.
- Standard catalog: ${CATALOG_COUNT} sizes across AS568, JIS B 2401 (= KS B 2805) P/G/V, ISO 3601-1 (= DIN 3771, GB/T 3452.1), S series and common metric sizes. Cross-references such as MS28775, NAS1612 and BS 1806/4518 are resolved to these sizes.
- Free engineering help: compound selection by medium and temperature, groove (gland) design, O-ring weight, cross-standard size conversion, failure diagnosis (compression set, extrusion, explosive decompression, chemical/thermal degradation, abrasion and more).

## Catalog by standard
${stds}

## Compounds (all made in-house)
${MATERIALS_EN.map(([c, d]) => `- ${c}: ${d}`).join('\n')}

## Size pages
- [Standard O-ring size chart](${SITE_URL}/o-ring) — all ${CATALOG_COUNT} sizes (AS568, ISO 3601, JIS B 2401, S series, metric) with ID × CS in mm.
- Size charts per standard (every size with ID, CS and OD; AS568 also in inches): [AS568](${SITE_URL}/o-ring/chart/as568), [ISO 3601](${SITE_URL}/o-ring/chart/iso3601), [JIS B 2401](${SITE_URL}/o-ring/chart/jis).
- One page per size, e.g. [AS568-214](${SITE_URL}/o-ring/as568-214), [JIS P22](${SITE_URL}/o-ring/jis-p22), [ISO 3601 25×3.55](${SITE_URL}/o-ring/iso3601-25x3.55): dimensions in mm and inch, cross-references between standards, compounds with service temperatures, weight per piece and recommended groove dimensions.
- Every size page also exists in 17 other languages, e.g. ${SITE_URL}/de/o-ring/as568-214 or ${SITE_URL}/ja/o-ring/jis-p22.

## Engineering guides (all in 18 languages, e.g. /de/materials, /ja/guides/failure)
- [O-ring material guide and media compatibility chart](${SITE_URL}/materials) — steam, oils, fuels, food, chemicals, refrigerants, brake fluid, semiconductor; one page per compound (e.g. ${SITE_URL}/materials/fkm).
- Which O-ring material for which medium — one page per medium with a short answer, compounds compared and FAQ: [steam](${SITE_URL}/guides/media/steam), [hydraulic oil](${SITE_URL}/guides/media/hydraulic-oil), [fuel](${SITE_URL}/guides/media/fuel), [food](${SITE_URL}/guides/media/food), [acids & chemicals](${SITE_URL}/guides/media/acids-chemicals), [refrigerant](${SITE_URL}/guides/media/refrigerant), [semiconductor](${SITE_URL}/guides/media/semiconductor) and more.
- [O-ring failure diagnosis](${SITE_URL}/guides/failure) — 12 failure modes with symptom, cause and fix.
- [O-ring groove design guide](${SITE_URL}/guides/groove) — depth, width and squeeze by cross-section for static and dynamic seals.
- [AS568 vs ISO 3601 vs JIS B 2401 — how to convert O-ring sizes](${SITE_URL}/guides/convert) — standards compared, closest cross-sections, worked examples from the catalog.
- [O-ring glossary](${SITE_URL}/guides/glossary) — squeeze, gland fill, stretch, durometer, compression set, extrusion, explosive decompression, back-up ring and more, each linked to the relevant guide.
- [How to order](${SITE_URL}/guides/ordering) — order from ${FACTS.moq} piece in any standard size and any compound: send size, compound and quantity; an engineer replies with price and lead time; proforma invoice, payment by bank transfer (T/T), ${FACTS.incoterm} by default (FOB, CIF, DAP on request), returns policy.
- [How to measure an O-ring](${SITE_URL}/guides/measure) — measure cross-section and inside diameter with a caliper, handle worn or flattened rings, then find the AS568 / ISO 3601 / JIS size from ID × CS.
- Material comparisons: ${VS_PAIRS.map(p => `[${p[0]} vs ${p[1]}](${SITE_URL}/guides/vs/${vsSlug(p)})`).join(', ')} — temperature, strengths, limits and media side by side.
- [O-ring chemical compatibility chart](${SITE_URL}/guides/compatibility) — 12 common media (steam, hydraulic oil, fuel, refrigerants, acids, brake fluid…) against compounds from NBR to FFKM (NBR, FKM, EPDM, VMQ, HNBR, FVMQ, PTFE, FFKM): recommended in order of preference, and which to avoid. Each medium links to its guide.
- [O-ring groove calculator](${SITE_URL}/tools/groove-calculator) — enter a cross-section and application to get recommended groove depth, width, squeeze and fill.
- [O-ring size finder](${SITE_URL}/tools/size-finder) — measured ID × CS (mm or inch) to the closest AS568 / ISO 3601 / JIS / S-series size.

## How to get a quote
Open ${SITE_URL} and type, for example, "AS568-214 FKM 500 pcs" or "ID 21.7 x CS 2.4 mm NBR 100 pcs". The AI confirms the size against the catalog and asks for any missing size, compound, quantity or operating conditions; then press "Request quote" and an engineer replies by email.

## Language versions
${langs}

## Policies
- [Terms](${SITE_URL}/terms)
- [Privacy](${SITE_URL}/privacy)
`;
  return new Response(body, { headers: { 'content-type': 'text/markdown; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
}
