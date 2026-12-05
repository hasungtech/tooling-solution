// 시장별 보강 — 서치콘솔에서 «노출은 많은데 순위가 낮은» 검색어를 그 언어 구매·설계 담당자의 표현으로 겨냥한다.
// (2026-11-29, 서치콘솔 상세: /de/guides/groove 노출 268·순위 66 «o ring verpressung», «o-ring nut berechnen», «einbaumaße o ring» 등)
//
// 페이지 하나·언어 하나 단위로 제목·설명·H1을 바꾸고, 필요하면 본문 단락과 FAQ(FAQPage JSON-LD)를 더한다.
// 숫자는 손으로 적지 않는다 — 홈 설계 값은 lib/calc grooveDesign에서, 재질 추천은 MEDIA_GUIDE({best}·{avoid})에서.
// 가격·납기·재고·금형 정보는 넣지 않는다. 다른 회사 상표 대신 일반 명칭(FKM·FPM·FFKM)만 쓴다.

import { grooveDesign } from '../calc';
import { FACTS } from '../facts';
import type { Lang } from '../i18n';
import { grooveBoost } from './boostGroove';

export interface PageBoost {
  title?: string;
  desc?: string;
  h1?: string;
  h1sub?: string;
  sections?: { h: string; p: string[] }[];
  faq?: [string, string][];
}

/** 독일어 소수 표기 (3,53) */
const de = (n: number, d = 2) => n.toFixed(d).replace('.', ',');
const g353 = grooveDesign(3.53, 'static_radial');
const gFace = grooveDesign(3.53, 'face');
const gDyn = grooveDesign(3.53, 'dynamic');
const rng = (g: { squeeze_pct: number; squeeze_range_pct: [number, number] }) => `${g.squeeze_pct} % (${g.squeeze_range_pct[0]}–${g.squeeze_range_pct[1]} %)`;

const BOOST: Partial<Record<Lang, Record<string, PageBoost>>> = {
  de: {
    groove: {
      title: 'O-Ring-Nut berechnen: Einbaumaße & Verpressung (ISO 3601-2)',
      desc: 'O-Ring-Nut berechnen: Einbaumaße (Nuttiefe, Nutbreite), Verpressung und Nutfüllung je Schnurstärke nach ISO 3601-2 – mit Formel, Rechenbeispiel und Nutrechner.',
      h1: 'O-Ring-Nut berechnen und auslegen',
      h1sub: 'Einbaumaße, Verpressung und Nutfüllung je Schnurstärke',
      sections: [
        {
          h: 'So berechnen Sie die O-Ring-Nut',
          p: [
            `Nuttiefe = Schnurstärke × (1 − Verpressung). Für eine statische Radialdichtung liegt die empfohlene Verpressung bei ${rng(g353)}.`,
            'Nutbreite = Querschnittsfläche des O-Rings ÷ (Nuttiefe × Nutfüllung). Die Nutfüllung sollte zwischen 60 und 85 % liegen, damit Wärmeausdehnung und Quellung Platz haben.',
            `Rechenbeispiel: Schnurstärke 3,53 mm, statisch radial → Nuttiefe ${de(g353.depth_mm)} mm, Nutbreite ${de(g353.width_mm, 1)} mm, Verpressung ${g353.squeeze_pct} %, Nutfüllung ${g353.fill_pct} %.`,
            'Die Einbaumaße für weitere Schnurstärken und Einbaufälle stehen in den Tabellen unten – oder rechnen Sie Ihre Nut direkt mit dem Nutrechner.',
          ],
        },
        {
          h: 'Welche Norm gilt für O-Ring-Nuten?',
          p: [
            'Die Einbauräume (Nuten) für O-Ringe in allgemeinen Anwendungen beschreibt ISO 3601-2. Die O-Ring-Maße selbst stehen in ISO 3601-1; die frühere deutsche Norm DIN 3771 wurde durch DIN ISO 3601 ersetzt.',
            'Zoll-Größen folgen AS568, japanische Größen JIS B 2401. Für die Nutauslegung gelten dieselben Regeln – entscheidend ist die Schnurstärke, nicht die Norm.',
          ],
        },
      ],
      faq: [
        ['Wie viel Verpressung braucht ein O-Ring?', `Richtwerte bei 3,53 mm Schnurstärke: statisch radial ${rng(g353)}, statisch axial ${rng(gFace)}, dynamisch ${rng(gDyn)}. Zu wenig Verpressung führt zu Leckage, zu viel zu Montageschäden und bleibender Verformung.`],
        ['Wie breit muss die O-Ring-Nut sein?', `So breit, dass die Nutfüllung höchstens etwa 85 % beträgt – bei quellenden Medien breiter. Beispiel 3,53 mm statisch radial: ${de(g353.width_mm, 1)} mm Nutbreite bei ${de(g353.depth_mm)} mm Nuttiefe.`],
        ['Gelten die Einbaumaße auch für Zoll-O-Ringe (AS568)?', 'Ja. Die Regeln für Verpressung und Nutfüllung hängen nicht von der Norm ab, sondern von der Schnurstärke. Die Tabellen enthalten auch die AS568-Schnurstärken 1,78 · 2,62 · 3,53 · 5,33 · 6,99 mm.'],
        ['Kann ich meine Nut prüfen lassen?', `Ja – senden Sie Zeichnung oder Wellen-/Bohrungsmaße. Ein Ingenieur prüft Verpressung und Nutfüllung und schlägt die passende O-Ring-Größe vor; gefertigt wird ab ${FACTS.moq} Stück.`],
      ],
    },
    'media:high-temperature': {
      title: 'O-Ring Hochtemperatur: welcher Werkstoff ist temperaturbeständig?',
      desc: 'Hochtemperatur-O-Ringe: welcher Werkstoff hält welche Temperatur – empfohlen {best}. Temperaturbeständige O-Ringe in allen Normgrößen, gefertigt in Korea ab {moq} Stück.',
      h1: 'Hochtemperatur-O-Ringe: welcher Werkstoff ist temperaturbeständig?',
    },
    // «o-ring kraftstoffbeständig»·«o-ring ölbeständig» — /de/guides/media/fuel 60. Platz (2026-11-30 Markttabelle DEU)
    'media:fuel': {
      title: 'Kraftstoffbeständige O-Ringe: welcher Werkstoff für Benzin und Diesel?',
      desc: 'O-Ringe kraftstoffbeständig (Benzin, Diesel, Heizöl): empfohlen {best}; ungeeignet {avoid}. Alle Normgrößen, gefertigt in Korea ab {moq} Stück.',
      h1: 'Kraftstoffbeständige O-Ringe: welcher Werkstoff?',
    },
    'media:hydraulic-oil': {
      title: 'Ölbeständige O-Ringe für Hydrauliköl: welcher Werkstoff?',
      desc: 'O-Ringe ölbeständig (Mineralöl, Hydrauliköl): empfohlen {best}; ungeeignet {avoid}. Alle Normgrößen, gefertigt in Korea ab {moq} Stück.',
      h1: 'Ölbeständige O-Ringe für Hydrauliköl: welcher Werkstoff?',
    },
    'media:brake-fluid': {
      title: 'Bremsflüssigkeitsbeständige O-Ringe: welcher Werkstoff?',
      desc: 'O-Ringe bremsflüssigkeitsbeständig (Glykol, DOT 3/4/5.1): empfohlen {best}; ungeeignet {avoid}. Alle Normgrößen, gefertigt in Korea ab {moq} Stück.',
      h1: 'Bremsflüssigkeitsbeständige O-Ringe: welcher Werkstoff?',
    },
  },
  fr: {
    // «fabricant joint torique norme alimentaire» — /fr/guides/media/food 64,9e place (2026-11-30 tableau marché FRA). Qualité FDA = note des données (à confirmer)
    'media:food': {
      title: 'Joint torique alimentaire : quel matériau choisir ?',
      desc: 'Joints toriques pour l’agroalimentaire et les boissons : matériaux recommandés {best} ; qualité FDA à confirmer selon l’application. Fabricant en Corée, toutes dimensions normalisées, dès {moq} pièce.',
      h1: 'Joint torique alimentaire : quel matériau choisir ?',
    },
    'materials:fkm': {
      title: 'Joint torique FKM : températures et résistance chimique | O-Ring Solution',
      h1: 'Joint torique FKM',
    },
    'materials:ffkm': {
      title: 'Joint torique FFKM (perfluoré) : chimie et haute température',
      h1: 'Joint torique FFKM (perfluoré)',
    },
  },
  es: {
    'media:brake-fluid': {
      title: 'Juntas tóricas para líquido de frenos: ¿qué material?',
      // «juntas toricas para liquido de frenos» 10,6.º puesto (2026-11-30 tabla mercado ESP) — descripción con los términos del comprador
      desc: 'Juntas tóricas para líquido de frenos (glicol, DOT 3, DOT 4, DOT 5.1): material recomendado {best}; evitar {avoid}. Todas las medidas estándar, fabricadas en Corea desde {moq} pieza.',
      h1: 'Juntas tóricas para líquido de frenos: ¿qué material elegir?',
    },
  },
  it: {
    // /it/materials 37º posto, 36 impressioni (2026-11-30 tabella mercato ITA) — FAQ «quale mescola» nel linguaggio di acquisti e manutenzione, senza numeri
    materials: {
      title: 'Mescole per O-ring: NBR, FKM (FPM), EPDM, VMQ, FFKM | O-Ring Solution',
      desc: 'Quale mescola per O-ring scegliere? NBR, FKM (FPM), EPDM, VMQ, HNBR, FVMQ, PTFE e FFKM a confronto: temperature d’esercizio, fluidi adatti e da evitare.',
      faq: [
        ['Qual è la mescola più usata per gli O-ring?', 'L’NBR (gomma nitrilica): è la prima scelta di uso generale per oli minerali, fluidi idraulici e grassi.'],
        ['Che differenza c’è tra FKM e FPM?', 'Nessuna: FKM (norma ASTM) e FPM (norma ISO) indicano lo stesso fluoroelastomero, scelto per calore, oli, carburanti e molti prodotti chimici.'],
        ['Quale mescola per vapore e acqua calda?', 'L’EPDM. Non va però usato con oli minerali né carburanti: per questi si sceglie NBR o FKM.'],
        ['Posso ordinare O-ring in mescole diverse in piccole quantità?', `Sì — tutte le mescole sono prodotte in Corea, in ogni misura standard, da ${FACTS.moq} pezzo.`],
      ],
    },
    'materials:fkm': {
      title: 'O-ring in FKM (FPM): temperature e resistenza chimica | O-Ring Solution',
      h1: 'O-ring in FKM (FPM)',
    },
    // «danneggiamento o'rings» 47,5º posto, 15 impressioni (2026-11-30 tabella mercato ITA) — risposta diretta + FAQ nel linguaggio dei manutentori
    failure: {
      title: 'Danneggiamento O-ring: 12 modi di guasto, cause e rimedi | O-Ring Solution',
      desc: 'Danneggiamento degli O-ring: estrusione, deformazione permanente, rigonfiamento, screpolature, danni di montaggio e altri modi di guasto, con sintomi, cause e rimedi.',
      h1: 'Danneggiamento degli O-ring: modi di guasto, cause e rimedi',
      sections: [
        {
          h: 'Come riconoscere il danneggiamento di un O-ring',
          p: [
            'Osservate l’O-ring smontato prima di sostituirlo: un anello appiattito, un bordo sfrangiato dal lato a bassa pressione, una superficie screpolata o un anello gonfio e molle indicano cause diverse.',
            'Annotate fluido, temperatura, pressione e tipo di tenuta (statica o dinamica). Con questi dati si sceglie la mescola giusta o si corregge la sede, invece di montare lo stesso O-ring che si romperà di nuovo.',
          ],
        },
      ],
      faq: [
        ['Perché un O-ring si danneggia?', 'Le cause più frequenti sono una mescola non compatibile con il fluido, una temperatura fuori dal campo d’impiego, un gioco di estrusione troppo grande, una compressione o un riempimento della sede errati e i danni durante il montaggio.'],
        ['Come si evita l’estrusione dell’O-ring?', 'Riducendo il gioco di estrusione, scegliendo una mescola più dura oppure aggiungendo un anello antiestrusione (back-up ring) dal lato a bassa pressione.'],
        ['Un O-ring gonfio è da sostituire?', 'Sì. Il rigonfiamento indica che la mescola non è compatibile con il fluido: va sostituito con una mescola adatta, non con lo stesso materiale.'],
        ['Posso inviare la foto di un O-ring danneggiato?', `Sì — con misure e condizioni d’esercizio un ingegnere indica la causa probabile e la mescola adatta. Produzione in Corea da ${FACTS.moq} pezzo.`],
      ],
    },
  },
};

/** id: 'groove' · 'failure' · 'materials' · 'materials:fkm' · 'media:<slug>' */
export function boostOf(lang: Lang, kind: string, code?: string): PageBoost | undefined {
  const own = BOOST[lang]?.[code ? `${kind}:${code.toLowerCase()}` : kind];
  if (own) return own;
  // 홈 설계 가이드 — 독일어처럼 모든 언어에 계산식·계산 예·규격·FAQ (lib/hub/boostGroove.ts)
  return kind === 'groove' && !code ? grooveBoost(lang) : undefined;
}

/** FAQ → FAQPage JSON-LD */
export const faqLd = (faq: [string, string][]) => ({
  '@type': 'FAQPage',
  mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
});
