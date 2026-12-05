// SEO·GEO 점수 (100점) — 2026-11-29 대표 지시 «작업할 때마다 점수를 매겨 줘». 매번 같은 기준, 데이터에서만 계산한다.
//
//  기술 건강 15 · 색인 25 · 검색 노출 20 · 클릭 15 · 순위 10 · GEO 15
//  - 기술: 실서비스 점검 ❌ 하나에 −5, ⚠️ 하나에 −1
//  - 색인: 핵심 페이지(사이트맵 core, 약 560쪽) 중 색인된 비율 — URL 검사 전수 조회 (2026-11-29 대표 결정, 그 전엔 표본 10쪽)
//  - 노출·클릭: 최근 28일, 목표(노출 30,000 · 클릭 1,000) 대비 제곱근 — 초반 성장을 잘 보이게
//  - 순위: 평균 순위 5위 이내 만점, 50위 이하 0점
//  - GEO: 준비 5(llms.txt 2 · AI 수집 허용 1 · 구조화 데이터 2) + AI 검색 인용 10(고정 질문 중 인용된 비율, docs/seo/geo-citations.json)
// 견적 문의 전환(방문→접수)은 점수에 넣지 않고 따로 적는다.

export interface ScoreInput {
  audit?: { fail: number; warn: number; llmsOk: boolean; aiBotsOk: boolean; ldShare: number } | null;
  gsc?: { impressions: number; clicks: number; position: number; indexed: number; sample: number;
    /** 조회 한도로 핵심 검사가 중간에 끊겼을 때 — 일부 결과 대신 직전 기록의 색인 점수를 쓴다 (2026-11-30) */
    carry?: { got: number; date: string } } | null;
  geo?: { checked: number; cited: number; date: string } | null;
}
export interface ScorePart { key: string; name: string; got: number; max: number; note: string }
export interface Score { total: number; parts: ScorePart[]; missing: string[] }

export const TARGET = { impressions: 30_000, clicks: 1_000 };
const r1 = (n: number) => Math.round(n * 10) / 10;
const clamp = (n: number) => Math.max(0, Math.min(1, n));

export function seoScore(i: ScoreInput): Score {
  const parts: ScorePart[] = [];
  const missing: string[] = [];
  const a = i.audit, g = i.gsc, geo = i.geo;
  if (a) parts.push({ key: 'tech', name: '기술 건강', max: 15, got: Math.max(0, 15 - 5 * a.fail - a.warn), note: `❌ ${a.fail} · ⚠️ ${a.warn}` });
  else { parts.push({ key: 'tech', name: '기술 건강', max: 15, got: 0, note: '점검 결과 없음' }); missing.push('실서비스 점검'); }
  if (g) {
    parts.push(g.carry
      ? { key: 'index', name: '색인', max: 25, got: g.carry.got, note: `조회 한도로 ${g.indexed}/${g.sample}쪽만 검사 — ${g.carry.date} 기록 유지` }
      : { key: 'index', name: '색인', max: 25, got: g.sample ? (25 * g.indexed) / g.sample : 0, note: `핵심 ${g.indexed}/${g.sample}` });
    parts.push({ key: 'imp', name: '검색 노출', max: 20, got: 20 * Math.sqrt(clamp(g.impressions / TARGET.impressions)), note: `28일 ${g.impressions.toLocaleString('en-US')}회 (목표 ${TARGET.impressions.toLocaleString('en-US')})` });
    parts.push({ key: 'clk', name: '클릭', max: 15, got: 15 * Math.sqrt(clamp(g.clicks / TARGET.clicks)), note: `28일 ${g.clicks}회 (목표 ${TARGET.clicks})` });
    parts.push({ key: 'pos', name: '순위', max: 10, got: g.impressions ? 10 * clamp((50 - g.position) / 45) : 0, note: `평균 ${g.position.toFixed(1)}위` });
  } else {
    for (const [key, name, max] of [['index', '색인', 25], ['imp', '검색 노출', 20], ['clk', '클릭', 15], ['pos', '순위', 10]] as const) parts.push({ key, name, max, got: 0, note: '서치콘솔 없음' });
    missing.push('서치콘솔');
  }
  const ready = a ? (a.llmsOk ? 2 : 0) + (a.aiBotsOk ? 1 : 0) + 2 * clamp(a.ldShare / 0.9) : 0;
  const cite = geo && geo.checked ? (10 * geo.cited) / geo.checked : 0;
  if (!geo?.checked) missing.push('AI 검색 인용 측정');
  parts.push({ key: 'geo', name: 'GEO (AI 검색)', max: 15, got: ready + cite, note: `준비 ${r1(ready)}/5 · 인용 ${geo?.checked ? `${geo.cited}/${geo.checked} (${geo.date})` : '미측정'}` });
  for (const p of parts) p.got = r1(p.got);
  return { total: Math.round(parts.reduce((s, p) => s + p.got, 0)), parts, missing };
}

export function scoreText(s: Score, prev?: { date: string; total: number } | null): string {
  const diff = prev ? ` (지난번 ${prev.date} ${prev.total}점 → ${s.total - prev.total >= 0 ? '+' : ''}${s.total - prev.total})` : '';
  return [
    `## SEO·GEO 점수: ${s.total} / 100${diff}`,
    '| 항목 | 점수 | 근거 |', '| --- | ---: | --- |',
    ...s.parts.map(p => `| ${p.name} | ${p.got} / ${p.max} | ${p.note} |`),
    ...(s.missing.length ? [`(측정 안 된 항목: ${s.missing.join(', ')} — 0점 처리)`] : []),
  ].join('\n');
}
