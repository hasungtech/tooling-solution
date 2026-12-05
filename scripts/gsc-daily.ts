// 매일 색인 돕기 (2026-11-29 대표 지시 «색인을 자동으로 매일») — 구글이 허용하는 방법만 쓴다.
//
// ① 구글에 사이트맵 다시 제출 (Search Console API sitemaps.submit — 서비스 계정 권한이 «전체»여야 함, «제한됨»이면 건너뛰고 알린다)
// ② Bing·Naver·Yandex 등에 «최근 3일 안에 바뀐 페이지»만 IndexNow 통보 (안 바뀐 페이지를 매일 보내지 않는다 — IndexNow 지침)
// ③ 핵심 페이지(사이트맵 core, 약 560쪽) 색인 여부를 URL 검사 API로 전부 조회 → 색인 n/전체, 상태별 수, 안 된 페이지 목록
//
// 하지 않는 것: 구글 Indexing API로 «색인 요청» — 채용공고·라이브 영상 전용이라 일반 페이지에 쓰면 구글 지침 위반.
//              서치콘솔 화면의 «색인 생성 요청» 버튼은 API가 없다 (사람만 누를 수 있음).
// 실행: GSC_SA_KEY='{...}' npx tsx scripts/gsc-daily.ts   (eval.yml daily 작업)
import { createSign } from 'node:crypto';
import { appendFileSync } from 'node:fs';
import { INDEXNOW_KEY } from '../lib/seo';
import { inspectCore, inspectUrls, kindTable, specSample } from './gsc-inspect';
import { CORE_UPDATED } from '../lib/sitemapData';
import { sitemapEntries } from '../lib/sitemapData';
import { LANGS, type Lang } from '../lib/i18n';
import { HREFLANG_MAP, SITE_URL, urlFor } from '../app/site';

const SITE = `${SITE_URL}/`;
const out: string[] = [];
const log = (s = '') => { out.push(s); console.log(s); };
const b64u = (b: Buffer | string) => Buffer.from(b).toString('base64url');

async function token(key: { client_email: string; private_key: string }, scope: string): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const head = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64u(JSON.stringify({ iss: key.client_email, scope, aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const sig = createSign('RSA-SHA256').update(`${head}.${claim}`).sign(key.private_key);
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${claim}.${b64u(sig)}` }),
  });
  const j = await r.json() as { access_token?: string; error?: string };
  if (!j.access_token) throw new Error(`토큰 발급 실패: ${j.error ?? r.status}`);
  return j.access_token;
}

const days = (iso: string) => (Date.now() - Date.parse(iso)) / 864e5;

async function main() {
  const raw = process.env.GSC_SA_KEY;
  log(`## 매일 색인 돕기 · ${new Date().toISOString().slice(0, 10)}`);
  const all = ['core', ...LANGS.map(l => `specs-${l}`)].flatMap(n => sitemapEntries(n, SITE_URL, HREFLANG_MAP, (l: Lang) => urlFor(l)) ?? []);

  // ② IndexNow — 최근 3일 안에 바뀐 페이지만
  const changed = all.filter(e => days(e.lastmod) <= 3).map(e => e.loc);
  if (changed.length && process.env.DRY) log(`- IndexNow: (시험 실행) 최근 3일 바뀐 ${changed.length}쪽 — 보내지 않음`);
  else if (changed.length) {
    const st: number[] = [];
    for (let i = 0; i < changed.length; i += 10000) {
      const r = await fetch('https://api.indexnow.org/indexnow', {
        method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' },
        body: JSON.stringify({ host: new URL(SITE_URL).host, key: INDEXNOW_KEY, keyLocation: `${SITE_URL}/${INDEXNOW_KEY}.txt`, urlList: changed.slice(i, i + 10000) }),
      }).catch(() => ({ status: 0 }) as Response);
      st.push(r.status);
    }
    log(`- IndexNow(Bing·Naver·Yandex): 최근 3일 바뀐 ${changed.length}쪽 통보 → HTTP ${st.join(', ')}`);
  } else log('- IndexNow: 최근 3일 바뀐 페이지 없음 — 보내지 않음');

  if (!raw) { log('- 구글: GSC_SA_KEY 없음 — 건너뜀'); return finish(); }
  const key = JSON.parse(raw) as { client_email: string; private_key: string };
  const enc = encodeURIComponent(SITE);

  // ① 사이트맵 다시 제출
  try {
    const tw = await token(key, 'https://www.googleapis.com/auth/webmasters');
    const r = await fetch(`https://www.googleapis.com/webmasters/v3/sites/${enc}/sitemaps/${encodeURIComponent(`${SITE_URL}/sitemap.xml`)}`, { method: 'PUT', headers: { authorization: `Bearer ${tw}` } });
    log(r.ok ? '- 구글 사이트맵 다시 제출: ✅' : `- 구글 사이트맵 다시 제출: ${r.status === 403 ? '⏸ 권한 부족 — 서치콘솔 «사용자 및 권한»에서 서비스 계정을 «전체»로 바꾸면 매일 제출됨' : `실패 HTTP ${r.status}`}`);
  } catch (e) { log(`- 구글 사이트맵 다시 제출: 실패 ${(e as Error).message}`); }

  // ③ 핵심 페이지 색인 조회 (scripts/gsc-inspect.ts)
  const tr = await token(key, 'https://www.googleapis.com/auth/webmasters.readonly');
  const { res, quota } = await inspectCore(tr);
  const ok = res.filter(r => r.verdict === 'PASS').length;
  log(`\n### 핵심 페이지 색인: ${ok} / ${res.length}${quota ? ' (조회 한도 도달 — 일부만)' : ''}`);
  const by = new Map<string, number>();
  for (const r of res) by.set(r.state, (by.get(r.state) ?? 0) + 1);
  log('| 상태 | 쪽 수 |\n| --- | ---: |');
  for (const [s, n] of [...by].sort((a, b) => b[1] - a[1])) log(`| ${s} | ${n} |`);
  const lang = (u: string) => (u.replace(SITE_URL, '').split('/')[1] ?? '').match(/^[a-z]{2}(-tw)?$/)?.[0] ?? 'en';
  const perLang = LANGS.map(l => { const rs = res.filter(r => lang(r.url) === l); return `${l} ${rs.filter(r => r.verdict === 'PASS').length}/${rs.length}`; });
  log(`\n언어별: ${perLang.join(' · ')}`);
  for (const l of kindTable(res)) log(l);
  log(`\n색인된 핵심 페이지: ${res.filter(r => r.verdict === 'PASS').map(r => r.url.replace(SITE_URL, '') || '/').join(', ') || '없음'}`);
  // 다시 읽기 진행 — 마지막 변경일(CORE_UPDATED) 이후에 구글이 읽은 핵심 페이지 수 (2026-12-02: 표본 전부 11/29에 멈춤)
  const recrawled = res.filter(r => r.crawl !== '-' && r.crawl >= CORE_UPDATED).length;
  log(`\n변경(${CORE_UPDATED}) 뒤 구글이 다시 읽은 핵심 페이지: ${recrawled} / ${res.filter(r => r.crawl !== '-').length}`);

  // 규격 페이지 표본 — 언어마다 2쪽(날짜로 돌림). 1만9천 쪽 전체가 «모름»·«미색인»·«색인» 중 어디에 몰렸는지 추세로 본다
  if (!quota) {
    const sp = await inspectUrls(tr, specSample(new Date().toISOString().slice(0, 10)));
    const sOk = sp.res.filter(r => r.verdict === 'PASS').length;
    const sBy = new Map<string, number>();
    for (const r of sp.res) sBy.set(r.state, (sBy.get(r.state) ?? 0) + 1);
    log(`\n### 규격 페이지 표본: 색인 ${sOk} / ${sp.res.length}${sp.quota ? ' (조회 한도 도달 — 일부만)' : ''}`);
    for (const [st, n] of [...sBy].sort((a, b) => b[1] - a[1])) log(`- ${st}: ${n}`);
    log(`규격 표본 요약 ${sOk}/${sp.res.length}`);
  }

  log(`\n핵심 색인 요약 ${ok}/${res.length}`);
  finish();
}

function finish() { if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, out.join('\n') + '\n'); }

main().catch(e => { log(`❌ 매일 색인 돕기 실패: ${(e as Error).message}`); finish(); process.exitCode = 1; });
