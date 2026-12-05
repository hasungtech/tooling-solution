// 관리자 흐름 자동 점검 — 비밀번호·실서비스 없이 가짜 저장소·AI·메일로 실제 화면을 눌러 본다 (2026-11-29 대표 결정).
// 순서: 견적 자동 채움 → 환율 빈칸 안내 → AI 회신 → 발송 → 팔로업 → 고객 답장으로 견적 고치기 → 단가 빈칸 막기 → PI·CI·PL → 목록
// 실행: npm run build 후 npm run e2e:admin   (CI check 작업에서 머지 전에 돈다)
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright';
import { aiCalls, sentMail, startMocks } from './e2e/mocks.mjs';

const PORT = 3177;
const BASE = `http://localhost:${PORT}`;
const NO = 'OR-20261129-E2E1';
const env = {
  ...process.env, UPSTASH_REDIS_REST_URL: 'http://localhost:4999', UPSTASH_REDIS_REST_TOKEN: 'x', KV_REST_API_URL: '', KV_REST_API_TOKEN: '',
  DASHBOARD_KEY: 'e2e-key', ANTHROPIC_BASE_URL: 'http://localhost:4999', ANTHROPIC_API_KEY: 'x', ANTHROPIC_MODEL: 'mock',
  SMTP_HOST: 'localhost', SMTP_PORT: '2525', SMTP_USER: 'team@example.com', SMTP_PASS: 'x', NOTIFY_TO: 'staff@example.com',
};
const steps = [];
const ok = (name, cond, info = '') => { steps.push([name, !!cond, info]); console.log(`${cond ? '✅' : '❌'} ${name}${info ? ` — ${info}` : ''}`); };

const stop = startMocks();
// 가짜 저장소가 이 프로세스 안에 있으니 시드는 비동기로 (동기 실행이면 저장소가 응답을 못 한다)
const seed = (...a) => new Promise((res, rej) => spawn('npx', ['tsx', 'scripts/e2e/seed.ts', ...a], { env, stdio: 'inherit' }).on('exit', c => (c ? rej(new Error('seed ' + c)) : res())));
await seed();
// 같은 포트에 예전 서버가 남아 있으면 예전 빌드 파일을 내줘 화면이 깨진다 — 먼저 확인
try { await fetch(BASE + '/api/health'); console.error(`포트 ${PORT}에 이미 서버가 있습니다 — 끄고 다시 실행하세요 (pkill -f next-server)`); process.exit(1); } catch { /* 비어 있음 */ }
// next를 직접 띄우고 프로세스 묶음째 끈다 (npx만 끄면 next-server가 남는다)
const srv = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(PORT)], { env, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
const killSrv = () => { try { process.kill(-srv.pid, 'SIGTERM'); } catch { srv.kill(); } };
let log = ''; srv.stdout.on('data', d => (log += d)); srv.stderr.on('data', d => (log += d));
for (let i = 0; i < 60; i++) { try { if ((await fetch(BASE + '/api/health')).ok) break; } catch {} await new Promise(r => setTimeout(r, 500)); }

const b = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
const c = await b.newContext({ viewport: { width: 1300, height: 900 } });
await c.addCookies([{ name: 'ors_dash', value: createHash('sha256').update('ors-dash|e2e-key').digest('hex'), url: BASE }]);
const p = await c.newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message));
const url = `${BASE}/admin/inquiries/${NO}`;
// 서버 액션 → 리디렉트가 끝날 때까지 기다린다 (주소에 기대한 결과가 나올 때까지 — 빠른 CI에서 앞질러 읽지 않게)
const click = async (sel, text, expect) => {
  await p.locator(sel, { hasText: text }).first().click();
  await p.waitForURL(u => expect.test(u.toString()), { timeout: 30000 }).catch(() => {});
  await p.waitForLoadState('networkidle'); await p.waitForTimeout(300);
};
const quoteText = () => p.locator('#quote').innerText();

try {
  await p.goto(url, { waitUntil: 'networkidle' });
  ok('견적 칸 자동 채움 (문의서 3줄)', (await p.locator('input[name=desc_2]').inputValue()).includes('41.5') && (await p.locator('input[name=qty_1]').inputValue()) === '1000');
  ok('질문만 품목 안내', (await quoteText()).includes('AS568-117'));

  for (let i = 0; i < 3; i++) await p.locator(`input[name=price_${i}]`).fill(['700', '280', '1500'][i]);
  await p.locator('input[name=rate]').fill('');
  await click('button', 'AI로 회신·PI 작성', /e=rate/);
  ok('환율 빈칸 → 견적 칸 안에 이유 표시', p.url().includes('e=rate') && (await quoteText()).includes('적용 환율'));

  await p.locator('input[name=rate]').fill('1380');
  await click('button', 'AI로 회신·PI 작성', /ok=draft/);
  ok('AI 회신 초안 작성', p.url().includes('ok=draft') && (await p.locator('#draft textarea[name=body]').inputValue()).length > 0);
  const replyIn = aiCalls.filter(x => /quotation engineer/.test(x.kind)).at(-1)?.user ?? '';
  ok('회신 AI에 질문만 품목·확인 줄 전달', replyIn.includes('OTHER ITEMS') && replyIn.includes('OPEN POINTS'));

  const pi = await p.request.get(`${url}/pi`);
  ok('PI PDF', pi.ok() && (await pi.body()).subarray(0, 5).toString() === '%PDF-');

  await p.locator('#draft input[name=confirm]').check();
  await click('#draft button', '고객에게 보내기', /ok=sent/);
  ok('고객에게 보내기 → 화면 정상', p.url().includes('ok=sent') && errs.length === 0 && (await p.locator('#draft').innerText()).includes('보낸 기록'), errs.join(' | '));
  ok('메일 실제 발송 (PI 첨부)', sentMail.some(m => m.includes('buyer@example.com') && m.includes('.pdf')));

  await click('#followup button', '초안 만들기', /ok=fumade/);
  ok('팔로업 초안', p.url().includes('ok=fumade') && (await p.locator('#followup textarea[name=fu_body]').count()) === 1);
  await p.locator('#followup input[name=confirm]').check();
  await click('#followup button', '팔로업 보내기', /ok=fusent/);
  ok('팔로업 발송', p.url().includes('ok=fusent'));

  await seed('reply');
  await p.goto(url, { waitUntil: 'networkidle' });
  ok('고객 답장 표시', (await p.locator('#replies').innerText()).includes('수량 변경'));
  await click('#replies button', '이 답장으로 견적 고치기', /ok=revised/);
  const q2 = await quoteText();
  ok('답장으로 견적 고치기', p.url().includes('ok=revised') && (await p.locator('input[name=qty_1]').inputValue()) === '2000' && (await p.locator('input[name=desc_2]').inputValue()).includes('AS568-117') && q2.includes('단가를 넣어'));
  ok('예전 회신 초안 버림', (await p.locator('#draft textarea[name=body]').count()) === 0);
  await click('button', 'AI로 회신·PI 작성', /e=noprice/);
  ok('새 품목 단가 빈칸 → 막고 이유 표시', p.url().includes('e=noprice') && (await quoteText()).includes('단가가 빈'));
  await p.locator('input[name=price_2]').fill('900');
  await click('button', 'AI로 회신·PI 작성', /ok=draft/);
  ok('수정 견적으로 회신 초안', p.url().includes('ok=draft'));

  await p.locator('#ship input[name=cartons]').fill('1');
  await p.locator('#ship input[name=grossKg]').fill('2.5');
  await click('#ship button', '저장', /ok=ship/);
  ok('선적 정보 저장', p.url().includes('ok=ship'));
  for (const k of ['ci', 'pl']) {
    const r = await p.request.get(`${url}/ship/${k}`);
    ok(`${k.toUpperCase()} PDF`, r.ok() && (await r.body()).subarray(0, 5).toString() === '%PDF-');
  }

  await p.goto(`${BASE}/admin/inquiries`, { waitUntil: 'networkidle' });
  ok('문의 목록', (await p.locator('body').innerText()).includes(NO));
  ok('화면 오류 없음', errs.length === 0, errs.join(' | '));
} catch (e) {
  ok('점검 진행', false, e.message.split('\n')[0] + (errs.length ? ' / 화면 오류: ' + errs.join(' | ') : ''));
  await p.screenshot({ path: 'e2e-admin-fail.png', fullPage: true }).catch(() => {});
} finally {
  await b.close(); killSrv(); stop();
}
const bad = steps.filter(s => !s[1]);
console.log(`\n관리자 흐름 점검: ${steps.length - bad.length}/${steps.length} 통과`);
if (process.env.GITHUB_STEP_SUMMARY) {
  const { appendFileSync } = await import('node:fs');
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## 관리자 흐름 점검\n${steps.map(([n, o, i]) => `- ${o ? '✅' : '❌'} ${n}${i ? ` — ${i}` : ''}`).join('\n')}\n`);
}
if (bad.length) { console.log(log.slice(-3000)); process.exit(1); }
process.exit(0);
