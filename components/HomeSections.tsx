// 홈 본문 01~05 (공구 · 피삭재 · 견적 흐름 · 생산·품질 · 회사 소개) — 디자인 캔버스 그대로 (lib/home/sections.ts).
// 서버에서 HTML로 그린다 — 검색엔진·AI 검색이 본문으로 읽는다. 미공개 언어는 영어.
import { SECTIONS } from '@/lib/home/sections';
import type { Lang } from '@/lib/i18n';
import ProductViewer from './ProductViewer';
import { SERIES, SERIES_EN } from '@/lib/catalog/series';

// 전체 시리즈 색인 — 「공구로 찾기」 카드에는 대표 시리즈만 있어, 카탈로그의 모든 시리즈를 같은 구역 아래에 자동으로 나열한다(시리즈가 늘면 따라 늘어난다).
const FAM: [string, Record<string, string>][] = [['D', { ko: '드릴', en: 'Drills', ja: 'ドリル', zh: '钻头' }], ['E', { ko: '엔드밀 · 커터 · 버', en: 'End mills · cutters · burrs', ja: 'エンドミル · カッター · バー', zh: '立铣刀 · 铣刀 · 旋转锉' }], ['R', { ko: '리머 · 보링', en: 'Reamers · boring', ja: 'リーマ · ボーリング', zh: '铰刀 · 镗刀' }], ['T', { ko: '탭', en: 'Taps', ja: 'タップ', zh: '丝锥' }]];
const IDX_T: Record<string, [string, string]> = { ko: ['전체 시리즈', '시리즈를 누르면 사이즈표와 치수 그림이 열립니다.'], en: ['All series', 'Select a series to open its size table and dimension drawing.'], ja: ['全シリーズ', 'シリーズを選ぶとサイズ表と寸法図が開きます。'], zh: ['全部系列', '点击系列即可打开尺寸表和尺寸图。'] };
const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
function seriesIndex(lang: string): string {
  const L = lang in IDX_T ? lang : 'en', [h, sub] = IDX_T[L];
  const groups = FAM.map(([f, nm]) => {
    const items = Object.keys(SERIES).filter(k => k[2] === f).sort().map(k => {
      const label = L === 'ko' ? SERIES[k].name : (SERIES_EN[k] ?? '').split(/,| — | \(/)[0];
      return `<a href="#p-${k}" style="background:#fff;border:1px solid #E6E6E8;padding:8px 12px;font-size:13.5px;color:#0E0E10;text-decoration:none;white-space:nowrap"><b style="font-family:var(--font-mono);font-weight:700">${k}</b> ${esc(label)}</a>`;
    }).join('');
    return `<div style="margin-top:18px"><div style="font-size:13px;font-weight:700;color:#8A5A00;margin-bottom:8px">${nm[L]}</div><div style="display:flex;flex-wrap:wrap;gap:8px">${items}</div></div>`;
  }).join('');
  return `<div id="all-series" style="margin-top:48px"><h3 style="margin:0;font-size:20px;font-weight:700;color:#0E0E10">${h} · ${Object.keys(SERIES).length}</h3><p style="margin:6px 0 0;font-size:14px;color:#6B6B70">${sub}</p>${groups}</div>`;
}

export default function HomeSections({ lang }: { lang: Lang }) {
  const raw = SECTIONS[(lang in SECTIONS ? lang : 'en') as keyof typeof SECTIONS];
  const cut = raw.indexOf('<!-- 02 MATERIAL -->'), end = raw.lastIndexOf('</div>\n</section>', cut);
  const html = cut > 0 && end > 0 ? raw.slice(0, end) + seriesIndex(lang) + raw.slice(end) : raw;
  return (
    <div className="ts-home" style={{ fontFamily: "'Noto Sans KR', var(--font-body)", color: '#39393B', background: '#fff', fontSize: 16.5 }}>
      <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
        <defs>
          <filter id="ts-rough" x="-5%" y="-20%" width="110%" height="140%">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={7} result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale={2.2} xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>
      <div dangerouslySetInnerHTML={{ __html: html }} />
      <ProductViewer lang={lang} />
    </div>
  );
}
