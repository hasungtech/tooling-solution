// 견적 접수 실서비스 점검 — 실제 /api/ticket으로 테스트 접수 1건을 넣어 시트·메일 전달까지 확인한다.
//
//   npm run smoke:ticket -- https://tooling-solution.vercel.app
//
// 시트 「접수」에 회사명 "[자동 점검]" 줄이 생기고 NOTIFY_TO로 메일이 가면 정상. 그 줄은 지워도 된다.
// GitHub Actions(.github/workflows/eval.yml, smoke 체크)에서 수동 실행한다 — 사이트를 바꾼 뒤 접수 경로 확인용.

import { createHash } from 'node:crypto';

const base = (process.argv[2] || '').replace(/\/$/, '');
if (!/^https?:\/\//.test(base)) {
  console.error('사용법: npm run smoke:ticket -- <사이트 주소>');
  process.exit(2);
}

async function powHeader(): Promise<Record<string, string>> {
  const res = await fetch(`${base}/api/challenge`);
  if (!res.ok) return {};
  const ch = (await res.json()) as { pow?: boolean; c?: string; bits?: number };
  if (!ch.pow || !ch.c || !ch.bits) return {};
  for (let n = 0; ; n++) {
    const d = createHash('sha256').update(`${ch.c}:${n.toString(36)}`).digest();
    let z = 0;
    for (const b of d) { if (b === 0) { z += 8; continue; } z += Math.clz32(b) - 24; break; }
    if (z >= ch.bits) return { 'x-pow': `${ch.c}.${n.toString(36)}` };
  }
}

async function main() {
  const health = await (await fetch(`${base}/api/health`)).json();
  console.log('health', JSON.stringify(health));
  const stamp = new Date().toISOString();
  const res = await fetch(`${base}/api/ticket`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(await powHeader()) },
    body: JSON.stringify({
      lang: 'en',
      elapsed: 5000,
      hp: '',
      form: { company: '[자동 점검] 테스트 접수 — 회신 불필요', name: 'Smoke Test', email: 'smoke-test@example.com', phone: '', pref: 'email' },
      context: {
        query: `[자동 점검 ${stamp}] AS568-214 FKM 100 pcs`,
        why: '접수 경로 점검 (시트·메일 전달 확인)',
        draft: '- 자동 점검용 테스트 접수입니다. 회신하지 마세요.',
        thread: [
          { role: 'user', text: 'AS568-214 FKM 100 pcs' },
          { role: 'assistant', text: 'AS568-214 (ID 24.99 × CS 3.53 mm) FKM 100 pcs — press Request quote.' },
        ],
      },
      consent: { use: true, transfer: true },
    }),
  });
  const body = await res.json().catch(() => ({}));
  console.log('ticket', res.status, JSON.stringify(body));
  if (res.status !== 200 || !(body as { delivered?: boolean }).delivered) process.exit(1);
  console.log(`✅ 접수 전달 성공 — 시트 「접수」에서 접수번호 ${(body as { no?: string }).no}를 확인하세요.`);
}

main();
