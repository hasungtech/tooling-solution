// 규격별 랜딩 페이지 데이터 (/o-ring/[slug], /<lang>/o-ring/[slug]) — 2026-11-04 대표 확정 시안(AS568-214) 기준.
//
// 숫자는 전부 카탈로그(lib/catalog)·계산(lib/calc)에서 나온다. 손으로 적지 않는다.
// 가격·납기·재고·금형 정보는 넣지 않는다. 화면 문구는 lib/specI18n.ts (18개 언어).

import { CATALOG } from '@/lib/catalog/data';
import { crossReference } from '@/lib/catalog/search';
import type { Material, SpecRecord } from '@/lib/catalog/types';
import { grooveDesign, oringWeight, type GrooveApp } from '@/lib/calc';
import { MATERIALS } from '@/lib/catalog/materials';
import { DEFAULT_LANG, type Lang } from '@/lib/i18n';
import { SPEC_T } from '@/lib/specI18n';

/** 페이지를 만드는 표준 (카탈로그 전체) */
export const SPEC_PAGE_STDS = ['AS568', 'ISO 3601', 'JIS B2401', 'S series', 'Metric'] as const;

const STD_SLUG: Record<string, string> = { AS568: 'as568', 'ISO 3601': 'iso3601', 'JIS B2401': 'jis', Metric: 'metric' };
/** 목록 페이지 앵커 이름 (S 계열은 주소 접두어가 없어 따로) */
const ANCHOR: Record<string, string> = { ...STD_SLUG, 'S series': 's-series' };

/** 목록 페이지 앵커 */
export const stdAnchor = (std: string): string => ANCHOR[std] ?? 'other';

/**
 * 주소용 이름 — 'AS568-214' → 'as568-214' (2026-11-04 공개 주소 유지),
 * 'P22' → 'jis-p22', 'S18' → 's18' (S 계열은 접두어 없이 — 2026-11-07 이전 주소 nok-s18은 next.config에서 이동), '25×3.55'(ISO) → 'iso3601-25x3.55', '25×3.5'(미터) → 'metric-25x3.5'
 */
export function specSlug(r: Pick<SpecRecord, 'key' | 'std' | 'no'>): string {
  const clean = (s: string) => s.toLowerCase().replace(/×/g, 'x').replace(/[^a-z0-9.]+/g, '-').replace(/^-|-$/g, '');
  if (r.std === 'AS568') return clean(r.key);
  if (r.std === 'S series') return clean(r.no);
  return `${STD_SLUG[r.std] ?? 'o'}-${clean(r.no)}`;
}

const langPrefix = (lang: Lang) => (lang === DEFAULT_LANG ? '' : `/${lang}`);
export const specPath = (r: Pick<SpecRecord, 'key' | 'std' | 'no'>, lang: Lang = DEFAULT_LANG): string =>
  `${langPrefix(lang)}/o-ring/${specSlug(r)}`;
export const sizesPath = (lang: Lang = DEFAULT_LANG, std?: string): string =>
  `${langPrefix(lang)}/o-ring${std ? `#${stdAnchor(std)}` : ''}`;

/** 규격별 치수표 페이지 (/o-ring/chart/<slug>) — 검색이 많은 3개 규격만 (2026-12-02) */
export const CHART_STDS = ['AS568', 'ISO 3601', 'JIS B2401'] as const;
const CHART_SLUG: Record<string, string> = { AS568: 'as568', 'ISO 3601': 'iso3601', 'JIS B2401': 'jis' };
export const chartSlug = (std: string) => CHART_SLUG[std];
export const chartStdOf = (slug: string) => CHART_STDS.find(s => CHART_SLUG[s] === slug);
export const chartPath = (std: string, lang: Lang = DEFAULT_LANG): string => `${langPrefix(lang)}/o-ring/chart/${CHART_SLUG[std]}`;

export function specPageRecords(): SpecRecord[] {
  return CATALOG.filter(r => (SPEC_PAGE_STDS as readonly string[]).includes(r.std));
}

let slugIndex: Map<string, SpecRecord> | null = null;
export function bySlug(slug: string): SpecRecord | undefined {
  slugIndex ??= new Map(specPageRecords().map(r => [specSlug(r), r]));
  return slugIndex.get(slug);
}

/** 화면에 보이는 이름 */
export function displayName(r: SpecRecord): string {
  switch (r.std) {
    case 'AS568': return `AS568-${r.no}`;
    case 'JIS B2401': return `JIS ${r.no}`;
    case 'S series': return r.no;
    case 'ISO 3601': return `ISO 3601 ${r.no}`;
    default: return `${r.no} mm`;
  }
}

/** 재질 사용 온도 — 숫자만 (언어 공통). lib/catalog/materials.ts의 온도와 같은 값 */
const COMPOUND_TEMP: Record<string, string> = {
  NBR: '−30 … +100 °C',
  FKM: '−20 … +200 °C',
  VMQ: '−55 … +200 °C',
  EPDM: '−50 … +150 °C',
  HNBR: '−30 … +150 °C',
  FVMQ: '−60 … +200 °C',
  PTFE: '−200 … +260 °C',
  FFKM: '≤ +320 °C',
};

export const STD_LABEL: Record<string, string> = {
  AS568: 'AS568 · BS 1806 · ISO 3601-1 (inch)',
  'ISO 3601': 'ISO 3601-1 metric · DIN 3771',
  'JIS B2401': 'JIS B 2401 (= KS B 2805)',
  'S series': 'S series',
  Metric: 'Metric',
};

/** 목록·이동 경로에 쓰는 짧은 표준 이름 */
/** S 계열 — 언어별 이름 (다른 표준은 코드 이름이 언어 공통) */
export const S_SERIES: Record<Lang, string> = {"en": "S series", "de": "S-Reihe", "es": "serie S", "fr": "série S", "pt": "série S", "it": "serie S", "pl": "seria S", "tr": "S serisi", "ru": "серия S", "ja": "Sシリーズ", "zh": "S系列", "zh-tw": "S系列", "ko": "S 계열", "vi": "dãy S", "id": "seri S", "th": "อนุกรม S", "hi": "S सीरीज़", "ar": "سلسلة S"};
export const stdLabelOf = (std: string, lang: Lang): string => (std === 'S series' ? S_SERIES[lang] : STD_LABEL[std] ?? std);
export const stdShortOf = (std: string, lang: Lang): string => (std === 'S series' ? S_SERIES[lang] : STD_SHORT[std] ?? std);

export const STD_SHORT: Record<string, string> = { AS568: 'AS568', 'ISO 3601': 'ISO 3601', 'JIS B2401': 'JIS B 2401', 'S series': 'S series', Metric: 'Metric' };

/** 부동소수 오차 (2.5 − 2.4 = 0.10000000000000009) 때문에 경계값이 밀리지 않게 */
const EPS = 1e-6;

const inch = (mm: number) => (mm / 25.4).toFixed(3);
const mm2 = (v: number) => v.toFixed(2);
/** 차이 표기 — 반올림 후 부호 (−0.00이 아니라 ±0.00) */
const sign = (raw: number) => {
  const v = Math.round(raw * 100) / 100;
  return (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(v).toFixed(2);
};

export interface SpecView {
  rec: SpecRecord;
  name: string;
  slug: string;
  id: string;
  cs: string;
  od: string;
  idIn: string;
  csIn: string;
  odIn: string;
  stdLabel: string;
  stdShort: string;
  sameAs: string;
  verifyNote: string | null;
  xref: { std: string; size: string; dims: string; diff: string; tag: 'same' | 'close' | 'diff'; href: string }[];
  compounds: { code: string; temp: string; weight: string }[];
  grooves: { label: string; squeeze: string; depth: string; width: string }[];
  nearby: { name: string; href: string }[];
}

export function specView(rec: SpecRecord, lang: Lang = DEFAULT_LANG): SpecView {
  const t = SPEC_T[lang];
  const name = displayName(rec);
  const od = rec.id_mm + 2 * rec.w_mm;
  const dash = Number(rec.no);
  const sameAs =
    rec.std === 'AS568' ? (dash < 900 ? t.same.as568(rec.no) : t.same.as568_900)
      : rec.std === 'JIS B2401' ? t.same.jis
        : rec.std === 'ISO 3601' ? t.same.iso
          : rec.std === 'S series' ? t.same.nok
            : t.same.metric;

  const xref = crossReference(rec).map(r => {
    const dId = r.id_mm - rec.id_mm;
    const dW = r.w_mm - rec.w_mm;
    const tag: 'same' | 'close' | 'diff' =
      Math.abs(dId) <= Math.max(0.15, rec.id_mm * 0.005) + EPS && Math.abs(dW) <= 0.05 + EPS ? 'same' : Math.abs(dW) <= 0.1 + EPS ? 'close' : 'diff';
    return {
      std: stdLabelOf(r.std, lang),
      size: r.no,
      dims: `${mm2(r.id_mm)} × ${mm2(r.w_mm)}`,
      diff: `ID ${sign(dId)} · CS ${sign(dW)}`,
      tag,
      href: specPath(r, lang),
    };
  });

  const compounds = MATERIALS.map(m => ({
    code: m.code,
    temp: m.code === 'FFKM' ? `${COMPOUND_TEMP.FFKM} (${t.comp.byGrade})` : COMPOUND_TEMP[m.code] ?? '',
    weight: `${oringWeight(rec.id_mm, rec.w_mm, m.code as Material, 1).each_g.toFixed(2)} g`,
  }));

  const grooves = (['static_radial', 'face', 'dynamic'] as GrooveApp[]).map(app => {
    const g = grooveDesign(rec.w_mm, app, rec.id_mm);
    return {
      label: t.groove.apps[app],
      squeeze: `${g.squeeze_pct} % (${g.squeeze_range_pct[0]}–${g.squeeze_range_pct[1]})`,
      depth: `${g.depth_mm.toFixed(2)} mm`,
      width: `${g.width_mm.toFixed(1)} mm`,
    };
  });

  // 같은 표준에서 앞뒤 3개
  const same = specPageRecords().filter(r => r.std === rec.std);
  const i = same.findIndex(r => r.key === rec.key);
  const nearby = same
    .slice(Math.max(0, i - 3), i + 4)
    .filter(r => r.key !== rec.key)
    .map(r => ({ name: displayName(r), href: specPath(r, lang) }));

  return {
    rec,
    name,
    slug: specSlug(rec),
    id: mm2(rec.id_mm),
    cs: mm2(rec.w_mm),
    od: mm2(od),
    idIn: inch(rec.id_mm),
    csIn: inch(rec.w_mm),
    odIn: inch(od),
    stdLabel: stdLabelOf(rec.std, lang),
    stdShort: stdShortOf(rec.std, lang),
    sameAs,
    verifyNote: rec.verified ? null : t.nokNote,
    xref,
    compounds,
    grooves,
    nearby,
  };
}
