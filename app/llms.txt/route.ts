// /llms.txt — AI 검색(ChatGPT·Claude·Perplexity·Gemini 등)이 회사를 정확히 요약하도록 주는 안내문 (GEO).
// 형식: https://llmstxt.org — 마크다운. 가격·납기·재고·생산 파트너사 이름은 넣지 않는다.

import { CATALOG_COUNT, COUNT_BY_STD, SERIES } from '@/lib/catalog/data';
import { FACTS } from '@/lib/facts';
import { LANGS } from '@/lib/i18n';
import { LANG_META, SITE_URL, urlFor } from '../site';

export const dynamic = 'force-static';

const SERIES_EN: Record<string, string> = {
  'TSD-G': 'general-purpose carbide drill Ø1–25 in 0.1 mm steps, 3xD/5xD with or without coolant, 8xD/12xD coolant, inch fractional/number/letter sizes',
  'TSD-HF': 'high-feed 3-flute through-coolant drill for volume production',
  'TSD-AL': 'high-helix drill for aluminium and copper alloys',
  'TSD-DH': 'deep-hole MQL drill, 10xD / 15xD / 20xD',
  'TSD-C': '90° spot / centre drill',
  'TSD-PR': 'pilot drill for deep-hole drilling',
  'TSE-G': 'general-purpose 4-flute end mill',
  'TSE-S': 'end mill for stainless steel',
  'TSE-H': 'hard-milling end mill for HRC 45–65 (square, ball, corner radius)',
  'TSE-NT': 'end mill for heat-resistant alloys and titanium',
  'TSE-AL': '3-flute end mill for aluminium',
  'TSR-ST': 'straight-flute reamer, H7 Ø1–25 plus 1/100 mm precision sizes Ø0.30–20.05 and inch',
  'TSR-HX': 'helical-flute H7 reamer',
  'TSD-SU': 'through-coolant drill for stainless steel, 3xD · 5xD',
  'TSD-NT': 'through-coolant drill for heat-resistant alloys and titanium, 3xD · 5xD',
  'TSD-HD': 'drill for hardened steel HRC 50–65',
  'TSD-FB': 'flat-bottom 180° drill, 2xD · 3xD',
  'TSD-MC': 'micro drill Ø0.03–2.99 in 0.01 mm steps, 3xD to 30xD',
  'TSD-ST': 'tap-drill + 90° chamfer step drill, M3–M16',
  'TSE-HP': '6-flute variable-helix end mill for dynamic (trochoidal) milling',
  'TSE-RF': 'chip-splitting roughing end mill',
  'TSE-HF': 'high-feed end mill',
  'TSE-LN': 'long-neck ball and square end mill Ø1–6',
  'TSE-MC': 'micro end mill Ø0.2–0.9',
  'TSE-BR': '5-axis conical taper-ball end mill',
  'TSE-CH': '90° chamfer mill',
  'TSE-TM': 'thread mill, M3–M16',
  'TSR-DR': 'drill-reamer for H7 holes without pre-drilling, Ø3–12',
  'TSD-CB': 'counterbore drill for socket-head bolts M3–M12 (hole + seat in one pass)',
  'TSD-CS': '90° 3-flute countersink',
  'TSD-CT': '60° lathe center drill (type A)',
  'TSD-HR': 'half-round flat-bottom drill Ø1–12 for inclined/cross holes',
  'TSD-GD': 'single-flute gun drill Ø2–12, 20xD/40xD',
  'TSE-KW': '2-flute keyway end mill, width tolerance e8',
  'TSE-TP': 'taper end mill for mold draft, 1°/2°/3° per side',
  'TSE-EG': 'single-flute engraving cutter 30°/60°',
  'TSE-TS': 'T-slot cutter for machine-table slots M6–M20',
  'TSE-KS': 'keyseat / woodruff / side-groove cutter',
  'TSE-DV': 'dovetail cutter 45°/60°',
  'TSE-UC': 'undercut (lollipop) cutter, 270° spherical edge',
  'TSE-RD': 'corner-rounding (convex radius) cutter R0.5–R5',
  'TSE-DM': '90° drill-mill (spot, chamfer, side milling)',
  'TSE-SF': 'single-flute end mill for plastics and thin aluminum',
  'TSR-BB': 'small boring bar for finishing bores Ø0.3–8',
  'TSD-SF': 'straight-flute coolant drill for cast iron and aluminium',
  'TSD-PC': 'PCB drill Ø0.1–6.5 on 3.175 mm shank',
  'TSD-BN': 'drill with burnishing edge for precision holes in aluminium',
  'TSE-TD': 'drill thread mill (hole, chamfer and thread in one tool)',
  'TSE-CV': 'concave-radius cutter R0.5–R10',
  'TSE-CP': 'up-cut, down-cut and compression router for wood, MDF, composites',
  'TSE-PC': 'PCB router Ø0.3–3.175',
  'TST-SP': 'solid carbide spiral-point tap (through holes)',
  'TST-CU': 'solid carbide spiral-flute tap (blind holes)',
  'TST-ST': 'solid carbide straight-flute tap (cast iron, hardened steel)',
  'TST-FM': 'solid carbide form tap (chipless)',
};

export function GET() {
  const series = Object.keys(SERIES).map(k => `- ${k}: ${SERIES_EN[k] ?? SERIES[k].name} (${COUNT_BY_STD[k] ?? 0} sizes)`).join('\n');
  const langs = LANGS.map(l => `- [${LANG_META[l].name}](${urlFor(l)})`).join('\n');
  const body = `# ${FACTS.brand}

> ${FACTS.brand} is a Korean brand of solid carbide cutting tools — drills, end mills and reamers — operated by ${FACTS.parent} and made in Korea by carbide-tool manufacturing partners with more than 40 years of experience. Customers type a part number, hole size, drawing, photo or question; an AI quoting engineer selects the tool, gives starting cutting data and diagnoses tool wear, and a human engineer replies with price and lead time.

Full reference: ${SITE_URL}/llms-full.txt

## Key facts
- Minimum order: ${FACTS.moq} piece. Standard tools and custom tools made to drawing.
- Price, lead time and stock are never stated by the AI — an engineer replies to each quote request.
- Standard catalog: ${CATALOG_COUNT} part numbers. Drill dimensions follow DIN 6537, end mills DIN 6527 (reference values, confirmed before ordering). Workpiece groups follow ISO 513 (P steel, M stainless, K cast iron, N non-ferrous, S heat-resistant alloys, H hardened steel).
- Payment: invoice + bank transfer (T/T) for export. Delivery ${FACTS.incoterm} by default; other Incoterms quoted on request.

## Series
${series}

## How to get a quote
Open ${SITE_URL} and type, for example, "SUS304, Ø8.5 hole 40 mm deep, 10 pcs" or "TSD-G-5DC-08.5 20 pcs". The AI matches the catalog, asks for missing workpiece or quantity, then press "Request quote".

## Language versions
${langs}

## Policies
- [Terms](${SITE_URL}/terms)
- [Privacy](${SITE_URL}/privacy)
`;
  return new Response(body, { headers: { 'content-type': 'text/markdown; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
}
