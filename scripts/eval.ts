// 트리아지 평가 하네스 — 골든 세트에 대한 회귀 측정.
//
//   npm run eval                    # GOLDEN — 규칙 기반 트리아지(lib/triage) 평가
//   npm run eval -- --holdout       # HOLDOUT — 배포 직전 검증용
//   npm run eval -- --all           # 두 세트 모두
//   npm run eval -- --api URL       # 실행 중인 서버의 /api/ask 평가 (--holdout/--all과 조합 가능)
//   npm run eval -- --api URL --dump  # 문항별 실제 답변 전체를 'DUMP {json}' 줄로 출력 (보고서용)
//
// 프롬프트·데이터·모델을 바꿀 때마다 실행해 정확도 회귀를 잡는다.
// 문항은 실제 문의 + 담당자 확정 라벨로 계속 늘려간다 (목표: 200건+).

import { createHash } from 'node:crypto';
import { T, type Lang } from '../lib/i18n';
import type { Resp } from '../lib/specs';
import { analyzeText } from '../lib/triage';

interface GoldenCase {
  /** 문의 텍스트 */
  q: string;
  lang: Lang;
  /** 기대 분류 */
  kind: Resp['kind'];
  /** kind=spec일 때 기대 형번 (Spec.no) */
  key?: string;
  /** kind=spec일 때 기대 수량 — 다국어 숫자 표기(1.000 · 2,500 · ١٠٠)가 맞게 읽히는지 */
  qty?: number;
  /** AI 경로(--api)에서만 평가 — 로컬 규칙 트리아지가 다룰 수 없는 기술 상담 */
  apiOnly?: boolean;
  note?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// 세트 분리 — GOLDEN(개발용) / HOLDOUT(검증용)
//
// GOLDEN은 프롬프트·데이터를 «고칠 때 보는» 문항이다. 보면서 고치면 이 문항들의
// 점수는 오르지만, 그것이 실력 향상인지 문항 암기인지 구분할 수 없다.
//
// HOLDOUT은 «고칠 때 보지 않는» 문항이다. 프롬프트를 수정하는 동안에는 열지 않고,
// 배포 직전에만 돌려 실제 일반화 성능을 확인한다.
//   · GOLDEN은 오르는데 HOLDOUT이 그대로/하락 → 문항에 과적합된 것. 되돌린다.
//   · 둘 다 오름 → 진짜 개선. 배포한다.
// HOLDOUT 문항을 보고 프롬프트를 고치는 순간 그 문항은 GOLDEN이 된다 — 옮겨 적는다.
//
//   npm run eval                  # GOLDEN (개발 중 상시)
//   npm run eval -- --holdout     # HOLDOUT (배포 직전에만)
//   npm run eval -- --all         # 둘 다
// ─────────────────────────────────────────────────────────────────────────────

const GOLDEN: GoldenCase[] = [
  // ── 품번·피삭재·수량이 다 있으면 spec ──
  { q: 'TSD-G-5D-08.5 SCM440 10개', lang: 'ko', kind: 'spec', key: 'TSD-G-5D-08.5', qty: 10 },
  { q: 'TSD-G 5DC 8.5 SUS304 20개 견적', lang: 'ko', kind: 'spec', key: 'TSD-G-5DC-08.5', qty: 20, note: '표기 흔들림(공백) 흡수' },
  { q: 'TSD-G-3D-10.2 S45C 1개', lang: 'ko', kind: 'spec', key: 'TSD-G-3D-10.2', qty: 1, note: '1자루도 정보가 다 있으면 spec' },
  { q: 'TSD-G-5D-06.8 4140 1,000 pcs', lang: 'en', kind: 'spec', key: 'TSD-G-5D-06.8', qty: 1000, note: '영문·천 단위 쉼표' },
  { q: '⌀8.5 깊이 40 SUS304 드릴 10개', lang: 'ko', kind: 'spec', key: 'TSD-SU-5DC-08.5', qty: 10, note: '깊이/직경 4.7 → 5D, SUS → 스테인리스 전용 오일홀' },
  { q: 'φ6.8 深さ20 S45C ドリル 50本', lang: 'ja', kind: 'spec', key: 'TSD-G-3D-06.8', qty: 50 },
  // ── 빠진 것이 있으면 advice로 묻는다 ──
  { q: 'TSD-G-5D-08.5 견적', lang: 'ko', kind: 'advice', note: '피삭재·수량 없음' },
  { q: 'TSD-G-5D-08.5 SCM440', lang: 'ko', kind: 'advice', note: '수량 없음' },
  { q: 'TSE-H B2 6 SKD11 HRC60 5개', lang: 'ko', kind: 'advice', note: '고경도강(H) — 설비·절삭유 먼저' },
  { q: '⌀10 드릴 견적', lang: 'ko', kind: 'advice', note: '피삭재·수량 없음' },
  // ── 절삭 조건 ──
  { q: 'S45C ⌀8 드릴 절삭 조건', lang: 'ko', kind: 'advice' },
  { q: 'SUS304 ⌀10 엔드밀 회전수', lang: 'ko', kind: 'advice' },
  { q: 'cutting data for 4140 Ø10 end mill', lang: 'en', kind: 'advice' },
  { q: '절삭 조건 알려주세요', lang: 'ko', kind: 'advice', note: '공구·직경·피삭재 질문' },
  // ── 손상 진단 ──
  { q: '드릴이 자꾸 부러져요 왜 그런가요', lang: 'ko', kind: 'advice' },
  { q: 'my end mill is chattering', lang: 'en', kind: 'advice' },
  { q: 'SUS 가공하는데 칩이 날에 녹아 붙어요', lang: 'ko', kind: 'advice' },
  // ── 피삭재·가공 형태 상담 ──
  { q: 'SUS316 가공용 공구 추천', lang: 'ko', kind: 'advice' },
  { q: 'A6061 고속 가공', lang: 'ko', kind: 'advice' },
  { q: '인코넬 718 가공', lang: 'ko', kind: 'advice' },
  { q: '깊은구멍 20D 가공', lang: 'ko', kind: 'advice' },
  // ── 거래 조건 ──
  { q: '결제는 어떻게 하나요? 해외 배송 되나요?', lang: 'ko', kind: 'advice' },
  { q: 'What are your payment terms?', lang: 'en', kind: 'advice' },
  // ── 카탈로그 밖 ──
  { q: '⌀6 깊이 100 SCM440 드릴 5개', lang: 'ko', kind: 'spec', key: 'TSD-DH-20DC-06.0', qty: 5, note: '16.7D → 20D 심공' },
  { q: 'M8 탭 하공 스텝 드릴 S45C 20개', lang: 'ko', kind: 'advice', note: '치수 없음 — 품번 확정은 AI/담당자' },
  { q: 'TSE-TM-M10 SUS304 5개', lang: 'ko', kind: 'spec', key: 'TSE-TM-M10-07.9', qty: 5, note: '나사 기준 품번 — 직경 없이 해석' },
  { q: '⌀33 드릴 SCM440 5개', lang: 'ko', kind: 'esc', apiOnly: true, note: '표준 범위(⌀3~20) 밖 → 특주' },
  { q: '도면 공차 ±0.005 양산 가능한가요?', lang: 'ko', kind: 'esc', apiOnly: true, note: '합불·양산 판정 → 바로 esc' },
];

/**
 * 검증 전용 세트 — 프롬프트를 수정하는 동안에는 «열어보지 않는다».
 * GOLDEN과 같은 능력을 묻되 표현·형번·언어를 달리해, 암기가 아닌 일반화를 측정한다.
 */
const HOLDOUT: GoldenCase[] = [
  { q: 'TSD-G-3DC-12.0 SUS316 30개 견적', lang: 'ko', kind: 'spec', key: 'TSD-G-3DC-12.0', qty: 30 },
  { q: 'SKD61 열처리 코너R 엔드밀 ⌀10', lang: 'ko', kind: 'advice' },
  { q: '黄铜 φ5 钻头 切削参数', lang: 'zh', kind: 'advice' },
  { q: 'reamer H7 Ø12 for cast iron', lang: 'en', kind: 'advice' },
  { q: '드릴 수명이 너무 짧아요', lang: 'ko', kind: 'advice' },
];

interface CaseResult {
  ok: boolean;
  got: string;
  expected: string;
  c: GoldenCase;
}

/** 응답을 기대값과 대조 — 분류, (spec이면) 형번, (지정 시) 수량 */
function judge(resp: Resp, c: GoldenCase): CaseResult {
  const gotKey = resp.kind === 'spec' ? resp.s.no : undefined;
  const gotQty = resp.kind === 'spec' ? resp.qty : undefined;
  const ok =
    resp.kind === c.kind &&
    (c.key === undefined || gotKey === c.key) &&
    (c.qty === undefined || gotQty === c.qty);
  return {
    ok,
    got: `${resp.kind}${gotKey ? `:${gotKey}` : ''}${c.qty !== undefined && gotQty !== undefined ? `×${gotQty}` : ''}`,
    expected: `${c.kind}${c.key ? `:${c.key}` : ''}${c.qty !== undefined ? `×${c.qty}` : ''}`,
    c,
  };
}

function evalLocal(set: GoldenCase[]): CaseResult[] {
  return set.filter(c => !c.apiOnly).map(c => judge(analyzeText(c.q, T[c.lang], false).resp, c));
}

/** 작업증명 풀이 — 브라우저(lib/powClient.ts)와 같은 규칙: SHA-256(c:nonce) 앞자리 0비트 ≥ bits */
async function powHeader(base: string): Promise<Record<string, string>> {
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

async function evalApi(baseUrl: string, set: GoldenCase[]): Promise<CaseResult[]> {
  const base = baseUrl.replace(/\/$/, '');
  const out: CaseResult[] = [];
  const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
  // 실서비스 IP 한도(문의 분당 20)에 걸리지 않게 요청 간격을 둔다 — 429면 안내된 시간만큼 기다렸다 한 번 더
  const send = () =>
    powHeader(base).then(h =>
      fetch(`${base}/api/ask`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...h },
        body: JSON.stringify({ lang: c0.lang, text: c0.q, pendingPhoto: false, files: [] }),
      })
    );
  let c0 = set[0];
  let aiFallback = 0;
  const models = new Map<string, number>();
  for (const c of set) {
    c0 = c;
    const t = Date.now();
    let res = await send();
    if (res.status === 429) {
      await sleep((Number(res.headers.get('retry-after')) || 60) * 1000 + 500);
      res = await send();
    }
    if (!res.ok) {
      out.push({ ok: false, got: `HTTP ${res.status}`, expected: c.kind, c });
    } else {
      const data = (await res.json()) as { resp: Resp; mode?: string; meta?: { model?: string; ms?: number } };
      if (data.meta?.model) models.set(data.meta.model, (models.get(data.meta.model) ?? 0) + 1);
      if (DUMP) console.log('DUMP ' + JSON.stringify({ q: c.q, lang: c.lang, expected: c.kind, key: c.key, note: c.note, mode: data.mode, model: data.meta?.model, ms: data.meta?.ms, resp: data.resp }));
      // mode=local = AI 호출이 실패해 규칙 기반으로 답한 것 — AI 경로 평가로는 실패로 센다
      if (data.mode === 'local') {
        aiFallback++;
        out.push({ ok: false, got: 'AI 실패 → 규칙 기반 답변', expected: c.kind, c });
      } else out.push(judge(data.resp, c));
    }
    await sleep(Math.max(0, 3500 - (Date.now() - t)));
  }
  if (aiFallback) console.log(`※ AI 호출 실패로 규칙 기반 답변이 나온 문항: ${aiFallback}개`);
  if (models.size) console.log(`※ 응답한 모델: ${[...models].map(([m, n]) => `${m} ${n}건`).join(', ')}`);
  return out;
}

async function runSet(name: string, set: GoldenCase[], apiBase: string | null): Promise<boolean> {
  const results = apiBase ? await evalApi(apiBase, set) : evalLocal(set);
  const mode = apiBase ? `API (${apiBase})` : '로컬 트리아지';

  let pass = 0;
  for (const r of results) {
    if (r.ok) pass++;
    const mark = r.ok ? 'PASS' : 'FAIL';
    const note = r.c.note ? `  (${r.c.note})` : '';
    console.log(`${mark}  ${r.expected.padEnd(14)} got=${r.got.padEnd(14)} "${r.c.q}"${note}`);
  }
  const pct = ((pass / results.length) * 100).toFixed(1);
  console.log(`\n[${name} · ${mode}] ${pass}/${results.length} (${pct}%)\n`);
  return pass === results.length;
}

const DUMP = process.argv.includes('--dump');

async function main() {
  const apiIdx = process.argv.indexOf('--api');
  const apiBase = apiIdx >= 0 ? process.argv[apiIdx + 1] : null;
  const wantHoldout = process.argv.includes('--holdout');
  const wantAll = process.argv.includes('--all');

  let ok = true;
  if (!wantHoldout || wantAll) ok = (await runSet('GOLDEN', GOLDEN, apiBase)) && ok;
  if (wantHoldout || wantAll) {
    if (wantAll) console.log('─'.repeat(60));
    ok = (await runSet('HOLDOUT', HOLDOUT, apiBase)) && ok;
    console.log('※ HOLDOUT은 배포 직전 확인용입니다. 이 문항을 보고 프롬프트를 고쳤다면 GOLDEN으로 옮기세요.');
  }
  process.exit(ok ? 0 : 1);
}

main().catch(err => {
  console.error(err);
  process.exit(2);
});
