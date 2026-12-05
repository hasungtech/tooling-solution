// 서치콘솔 보고 — 색인 현황·검색어·노출·클릭을 서치콘솔 API로 읽어 실행 요약에 남긴다 (읽기 전용).
//
// 설정: GitHub Actions secret `GSC_SA_KEY` = 서비스 계정 JSON 키 전체. 서치콘솔 «사용자 및 권한»에
//       그 서비스 계정 이메일을 «제한됨»으로 추가해 두어야 한다 (2026-11-27 대표 설정).
// 실행: GSC_SA_KEY='{...}' npm run gsc  [사이트 속성, 기본 https://www.oringsolution.ai/]
// 키 값·토큰은 어디에도 출력하지 않는다. 키가 없으면 건너뛰고 0으로 끝난다 (seo 점검을 막지 않음).

import { createSign } from 'node:crypto';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { scoreText, seoScore, type ScoreInput } from '../lib/seoScore';
import { inspectCore, kindTable } from './gsc-inspect';

const SITE = process.argv[2] || 'https://www.oringsolution.ai/';
const ORIGIN = SITE.replace(/\/$/, '');
const SAMPLE = ['/', '/o-ring', '/o-ring/as568-214', '/guides', '/guides/groove', '/tools/groove-calculator', '/tools/size-finder', '/materials/fkm', '/de', '/ja'];

const out: string[] = [];
const log = (s = '') => { out.push(s); console.log(s); };
const b64u = (b: Buffer | string) => Buffer.from(b).toString('base64url');

async function token(key: { client_email: string; private_key: string }): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const head = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64u(JSON.stringify({
    iss: key.client_email, scope: 'https://www.googleapis.com/auth/webmasters.readonly',
    aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600,
  }));
  const sig = createSign('RSA-SHA256').update(`${head}.${claim}`).sign(key.private_key);
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${claim}.${b64u(sig)}` }),
  });
  const j = await r.json() as { access_token?: string; error?: string; error_description?: string };
  if (!j.access_token) throw new Error(`토큰 발급 실패: ${j.error ?? r.status} ${j.error_description ?? ''}`);
  return j.access_token;
}

async function api<T>(tok: string, path: string, body?: object): Promise<T> {
  const base = path.startsWith('/v1/') ? 'https://searchconsole.googleapis.com' : 'https://www.googleapis.com/webmasters/v3';
  const r = await fetch(base + path, {
    method: body ? 'POST' : 'GET',
    headers: { authorization: `Bearer ${tok}`, ...(body ? { 'content-type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await r.json() as T & { error?: { message?: string } };
  if (!r.ok) throw new Error(`${path.split('?')[0]} → HTTP ${r.status} ${j.error?.message ?? ''}`);
  return j;
}

const day = (d: number) => new Date(Date.now() - d * 864e5).toISOString().slice(0, 10);
type Row = { keys?: string[]; clicks: number; impressions: number; ctr: number; position: number };

/** 방문 → 문의 깔때기 (사이트 /api/funnel, 숫자만) — 서치콘솔 키와 상관없이 */
async function funnel() {
  try {
    const j = await (await fetch(`${ORIGIN}/api/funnel?days=14`)).json() as { steps: Record<string, number>; byLanding: Record<string, Record<string, number>> };
    const s = j.steps;
    log(`## 방문 → 문의 (최근 14일, 방문 수)`);
    log(`방문 ${s.visit} → AI 질문 ${s.ask} → 답변 ${s.answer} → 문의서 ${s.sheet_add} → 보내기 ${s.send_open} → 양식 ${s.form_view} → 접수 시도 ${s.submit} → 접수 ${s.ticket_ok} (AI 실패 ${s.ask_fail} · 접수 실패 ${s.ticket_fail})`);
    for (const [pg, v] of Object.entries(j.byLanding)) if (v.visit) log(`- 도착 ${pg}: 방문 ${v.visit} · 질문 ${v.ask} · 문의서 ${v.sheet_add} · 접수 ${v.ticket_ok}`);
    log('');
  } catch (e) { log(`방문 → 문의: 읽기 실패 ${(e as Error).message}`); }
}

/** SEO·GEO 점수 (lib/seoScore.ts) — 점검 요약(.seo-audit.json) + 서치콘솔 + AI 인용 기록(docs/seo/geo-citations.json) */
let gscData: ScoreInput['gsc'] = null;
function score() {
  const read = <T>(f: string): T | null => { try { return existsSync(f) ? (JSON.parse(readFileSync(f, 'utf8')) as T) : null; } catch { return null; } };
  const geoLog = read<{ checks: { date: string; checked: number; cited: number }[] }>('docs/seo/geo-citations.json');
  const hist = read<{ date: string; total: number }[]>('docs/seo/score-history.json');
  const sc = seoScore({ audit: read('.seo-audit.json'), gsc: gscData, geo: geoLog?.checks.at(-1) ?? null });
  log('\n' + scoreText(sc, hist?.at(-1) ?? null));
  log(`SEO·GEO 점수 ${sc.total}`);
}

async function main() {
  await funnel();
  const raw = process.env.GSC_SA_KEY;
  if (!raw) { console.log('서치콘솔 보고: GSC_SA_KEY 없음 — 건너뜀'); score(); return finish(); }
  let key: { client_email: string; private_key: string };
  try { key = JSON.parse(raw); } catch { throw new Error('GSC_SA_KEY가 JSON이 아님 — 키 파일 내용 전체를 붙여 넣었는지 확인'); }
  const tok = await token(key);

  log(`## 서치콘솔 보고 · ${SITE} · ${new Date().toISOString().slice(0, 10)}`);
  const sites = await api<{ siteEntry?: { siteUrl: string; permissionLevel: string }[] }>(tok, '/sites');
  const me = sites.siteEntry?.find(s => s.siteUrl === SITE);
  log(`- 권한: ${me ? me.permissionLevel : `❌ 이 속성 권한 없음 (보이는 속성: ${(sites.siteEntry ?? []).map(s => s.siteUrl).join(', ') || '없음'})`}`);
  if (!me) { process.exitCode = 1; score(); return finish(); }

  const enc = encodeURIComponent(SITE);
  const start = day(30), end = day(2);
  const q = (dimensions: string[], rowLimit = 20) =>
    api<{ rows?: Row[] }>(tok, `/sites/${enc}/searchAnalytics/query`, { startDate: start, endDate: end, dimensions, rowLimit });
  const [tot, byQuery, byPage, byCountry] = await Promise.all([q([]), q(['query']), q(['page']), q(['country'], 10)]);
  const t = tot.rows?.[0];
  log(`- 기간 ${start} ~ ${end}: 노출 ${t?.impressions ?? 0} · 클릭 ${t?.clicks ?? 0}${t ? ` · 평균 순위 ${t.position.toFixed(1)}` : ''}`);
  const table = (title: string, rows: Row[] | undefined, fmt = (k: string) => k) => {
    log(`\n### ${title}`);
    if (!rows?.length) return log('(아직 데이터 없음)');
    log('| 항목 | 노출 | 클릭 | 순위 |\n| --- | ---: | ---: | ---: |');
    for (const r of rows) log(`| ${fmt(r.keys![0])} | ${r.impressions} | ${r.clicks} | ${r.position.toFixed(1)} |`);
  };
  table('검색어 상위', byQuery.rows);
  table('페이지 상위', byPage.rows, k => k.replace(ORIGIN, '') || '/');
  table('국가 상위', byCountry.rows, k => k.toUpperCase());

  // 기회 목록 (2026-11-30) — 제목·설명을 고치면 클릭이 늘 수 있는 곳: 노출은 있는데 클릭이 0인 페이지, 순위 4~20위(첫 화면 근처) 검색어
  const [pg250, qy250] = await Promise.all([q(['page'], 250), q(['query'], 250)]);
  const noClick = (pg250.rows ?? []).filter(r => r.clicks === 0 && r.impressions >= 5).sort((a, b) => b.impressions - a.impressions).slice(0, 15);
  table('기회 — 노출은 있는데 클릭 0인 페이지', noClick, k => k.replace(ORIGIN, '') || '/');
  const near = (qy250.rows ?? []).filter(r => r.position >= 4 && r.position <= 20 && r.impressions >= 3).sort((a, b) => b.impressions - a.impressions).slice(0, 15);
  table('기회 — 순위 4~20위 검색어 (조금만 오르면 첫 화면)', near);

  // 시장별 (2026-11-30) — 노출 상위 국가(한국 제외) 8곳의 검색어·페이지. 그 시장 표현으로 제목·설명을 손볼 근거
  const qc = (country: string, dim: string, rowLimit: number) =>
    api<{ rows?: Row[] }>(tok, `/sites/${enc}/searchAnalytics/query`, {
      startDate: start, endDate: end, dimensions: [dim], rowLimit,
      dimensionFilterGroups: [{ filters: [{ dimension: 'country', operator: 'equals', expression: country }] }],
    });
  const markets = [...(byCountry.rows ?? [])].filter(r => r.keys![0] !== 'kor').sort((a, b) => b.impressions - a.impressions).slice(0, 8);
  for (const m of markets) {
    const c = m.keys![0];
    try {
      const [mq, mp] = await Promise.all([qc(c, 'query', 8), qc(c, 'page', 5)]);
      table(`시장 ${c.toUpperCase()} — 검색어 (노출 ${m.impressions} · 클릭 ${m.clicks})`, mq.rows);
      table(`시장 ${c.toUpperCase()} — 페이지`, mp.rows, k => k.replace(ORIGIN, '') || '/');
    } catch (e) { log(`\n시장 ${c.toUpperCase()}: 읽기 실패 ${(e as Error).message}`); }
  }

  const sm = await api<{ sitemap?: { path: string; lastDownloaded?: string; errors?: string; warnings?: string; contents?: { type: string; submitted?: string }[] }[] }>(tok, `/sites/${enc}/sitemaps`);
  log('\n### 사이트맵');
  for (const s of sm.sitemap ?? []) log(`- ${s.path} · 마지막 읽음 ${s.lastDownloaded?.slice(0, 10) ?? '-'} · 제출 ${s.contents?.map(c => c.submitted).join('/') ?? '-'} · 오류 ${s.errors ?? 0} · 경고 ${s.warnings ?? 0}`);
  if (!sm.sitemap?.length) log('(제출된 사이트맵 없음)');

  log('\n### 색인 표본 (URL 검사)');
  log('| 페이지 | 판정 | 상태 | 마지막 크롤링 |\n| --- | --- | --- | --- |');
  let indexed = 0;
  for (const p of SAMPLE) {
    try {
      const r = await api<{ inspectionResult?: { indexStatusResult?: { verdict?: string; coverageState?: string; lastCrawlTime?: string } } }>(
        tok, '/v1/urlInspection/index:inspect', { inspectionUrl: ORIGIN + p, siteUrl: SITE, languageCode: 'ko' });
      const s = r.inspectionResult?.indexStatusResult;
      if (s?.verdict === 'PASS') indexed++;
      log(`| ${p} | ${s?.verdict ?? '-'} | ${s?.coverageState ?? '-'} | ${s?.lastCrawlTime?.slice(0, 10) ?? '-'} |`);
    } catch (e) { log(`| ${p} | 오류 | ${(e as Error).message} | - |`); }
  }
  // 점수의 «색인»은 핵심 페이지 전수 기준 (2026-11-29 대표 결정 — 표본 10쪽 대신)
  const core = await inspectCore(tok);
  const coreOk = core.res.filter(r => r.verdict === 'PASS').length;
  log(`\n### 핵심 페이지 색인: ${coreOk} / ${core.res.length}${core.quota ? ' (조회 한도 도달 — 일부만)' : ''}`);
  for (const l of kindTable(core.res)) log(l);
  log(`\n서치콘솔 요약 · 노출 ${t?.impressions ?? 0} · 클릭 ${t?.clicks ?? 0} · 표본 색인 ${indexed}/${SAMPLE.length} · 핵심 색인 ${coreOk}/${core.res.length}`);
  // 조회 한도로 끊긴 일부 결과로는 점수를 매기지 않는다 — 직전 기록의 색인 점수 유지 (2026-11-30 저녁: 2/18로 점수가 매겨짐)
  let carry: { got: number; date: string } | undefined;
  if (core.quota) {
    try {
      const last = (JSON.parse(readFileSync('docs/seo/score-history.json', 'utf8')) as { date: string; index: number }[]).at(-1);
      if (last) carry = { got: last.index, date: last.date };
    } catch { /* 기록 없음 — 일부 결과 그대로 */ }
  }
  gscData = { impressions: t?.impressions ?? 0, clicks: t?.clicks ?? 0, position: t?.position ?? 0, indexed: coreOk, sample: core.res.length, carry };
  score();
  finish();
}

function finish() {
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, out.join('\n') + '\n');
}

main().catch(e => { console.log(`❌ 서치콘솔 보고 실패: ${(e as Error).message}`); score(); finish(); process.exitCode = 1; });
