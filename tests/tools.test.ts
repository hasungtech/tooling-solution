// Tooling Solution — 공구 카탈로그·절삭 조건·규칙 기반 답변(폴백)·문의서 안전망
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../lib/i18n';

test('카탈로그 — 품번 해석이 표기 흔들림에도 같은 key', async () => {
  const { findPartKey, byKey } = await import('../lib/catalog/search');
  const k = findPartKey('TSD-G-5D-08.5');
  assert.equal(k, 'TSD-G-5D-08.5');
  assert.equal(findPartKey('tsd-g 5d 8.5 10개 견적'), 'TSD-G-5D-08.5');
  const r = byKey('TSD-G-5D-08.5')!;
  assert.equal(r.family, 'D');
  assert.equal(r.id_mm, 8.5);
  assert.ok(r.w_mm >= 5 * 8.5, '5D 드릴은 유효장이 5×D 이상');
  assert.equal(findPartKey('TSD-G-5D-99.9'), null, '없는 품번을 만들지 않는다');
});

test('절삭 조건 — 회전수 = 1000·Vc / (π·D), 깊은구멍은 감속', async () => {
  const { cuttingConditions } = await import('../lib/calc');
  const r = cuttingConditions('D', 'P', 10, 2, 3);
  assert.equal(Math.round((1000 * r.vc_m_min) / (Math.PI * 10) / 10), Math.round(r.rpm / 10));
  const deep = cuttingConditions('D', 'P', 10, 2, 15);
  assert.ok(deep.rpm < r.rpm);
  const em = cuttingConditions('E', 'H', 6, 4);
  assert.ok(em.feed_per_tooth_mm != null && em.feed_mm_min > 0);
});

test('폴백 — 피삭재·수량이 빠지면 품번을 알려 주고 묻는다', async () => {
  const { analyzeText } = await import('../lib/triage');
  const r = analyzeText('TSD-G-5D-08.5 견적', T.ko, false).resp;
  assert.equal(r.kind, 'advice');
  assert.match(r.kind === 'advice' ? r.adv.tx : '', /TSD-G-5D-08\.5/);
  assert.ok(r.lines?.length, '문의서에 담는다');
});

test('폴백 — 품번·피삭재·수량이 다 있으면 spec, 피삭재는 ISO 그룹', async () => {
  const { analyzeText } = await import('../lib/triage');
  const r = analyzeText('TSD-G-5D-08.5 SCM440 10개', T.ko, false).resp;
  assert.equal(r.kind, 'spec');
  if (r.kind === 'spec') { assert.equal(r.mat, 'P'); assert.equal(r.qty, 10); }
});

test('폴백 — 구멍 치수만 주면 드릴을 찾는다 (SUS는 오일홀)', async () => {
  const { nearestByDims } = await import('../lib/triage');
  const s = nearestByDims({ id: 8.5, w: 40 }, 'SUS304 ⌀8.5 깊이 40 드릴')!;
  assert.ok(s, '찾음');
  assert.match(s.no, /^TSD-G-5DC-08\.5$/);
});

test('폴백 — 절삭 조건 질문은 계산 결과, 숫자는 계산에서', async () => {
  const { analyzeText } = await import('../lib/triage');
  const r = analyzeText('S45C ⌀8 드릴 절삭 조건', T.ko, false).resp;
  assert.equal(r.kind, 'advice');
  assert.match(r.kind === 'advice' ? r.adv.tx : '', /rpm/);
});

test('폴백 — 증상은 손상 진단, 가격·납기 숫자 없음', async () => {
  const { analyzeText } = await import('../lib/triage');
  const r = analyzeText('드릴이 자꾸 부러져요 왜 그런가요', T.ko, false).resp;
  assert.equal(r.kind, 'advice');
  assert.ok(!/\d\s*원|USD|\$|\d+\s*일 이내/.test(r.kind === 'advice' ? r.adv.tx : ''));
});

test('안전망 — AI가 품목을 안 담아도 고객 문장에서 담는다', async () => {
  const { textLines } = await import('../lib/inquiryText');
  const ls = textLines('TSD-G-5D-08.5 20개, SUS304 ⌀6.8 깊이 30 드릴 10개 그리고 HRC60 볼 엔드밀 ⌀6');
  assert.ok(ls.some(l => l.key === 'TSD-G-5D-08.5' && l.qty === 20));
  assert.ok(ls.length >= 2);
});

test('공개 4개 언어 사전 — 오링 흔적 없음', () => {
  for (const l of ['ko', 'en', 'ja', 'zh'] as const) {
    const s = JSON.stringify(T[l]);
    assert.ok(!/O-?ring|오링|AS568|NBR|FKM|Oリング|O型圈/i.test(s), `${l} 사전에 오링 문구`);
  }
});
