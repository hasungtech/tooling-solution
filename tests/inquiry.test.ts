// 문의서(견적 목록) — 2026-11-28 대표 결정: 문의창 하나 + 문의서 표, 재질·수량은 비어도 접수, «살 것»과 «물어본 것» 구분.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyOps, counts, editLine, type InqLine } from '../lib/inquiry';
import { aiOps, readTicketLines, respOps, ticketLinesText, ticketTag } from '../lib/inquiryServer';
import { INQ_T } from '../lib/inquiryI18n';
import { LANGS, T } from '../lib/i18n';
import { analyzeText } from '../lib/triage';

const sheetOf = (ops: Parameters<typeof applyOps>[1]) => applyOps([], ops).sheet;

test('AI 작업 — 표준 규격은 카탈로그로, 비표준 치수는 엔지니어 확인 줄로', () => {
  const ops = aiOps(
    [
      { action: 'add', key: 'AS568-010', mat: 'NBR', qty: 500, intent: 'quote' },
      { action: 'add', key: 'P22', qty: 1000 },
      { action: 'add', id_mm: 41.5, w_mm: 2.8, mat: 'FKM', qty: 50 },
      { action: 'add', key: 'AS568-117', mat: 'HNBR', intent: 'question' },
      { action: 'add' }, // 아무것도 없으면 버린다
      { action: 'update', ref: 9, mat: 'FKM' }, // 범위 밖 ref는 버린다
    ],
    0
  );
  assert.equal(ops.length, 4);
  const sheet = sheetOf(ops);
  assert.deepEqual(sheet.map(l => [l.label, l.status, l.on]), [
    ['AS568-010', 'quote', true],
    ['JIS P22', 'quote', true],
    ['41.5 × 2.8', 'check', true],
    ['AS568-117', 'question', false],
  ]);
  const p22 = sheet[1];
  assert.equal(p22.mat, null, '말하지 않은 재질은 비워 둔다 (NBR로 채우지 않는다)');
  assert.equal(p22.idmm, 21.8);
  assert.equal(sheet[3].qty, null);
});

test('같은 규격을 다시 담으면 합치고, 질문만 → 견적으로 올린다', () => {
  let sheet = sheetOf([{ op: 'add', line: { key: 'AS568-117', label: 'AS568-117', mat: 'HNBR', qty: null, status: 'question' } }]);
  assert.equal(counts(sheet).quote, 0);
  sheet = applyOps(sheet, [{ op: 'add', line: { key: 'AS568-117', label: 'AS568-117', mat: null, qty: 300, status: 'quote' } }]).sheet;
  assert.equal(sheet.length, 1);
  assert.deepEqual([sheet[0].mat, sheet[0].qty, sheet[0].status, sheet[0].on], ['HNBR', 300, 'quote', true]);
});

test('줄 번호(ref)는 요청 때의 순서로 — 고치기·빼기', () => {
  const base = sheetOf([
    { op: 'add', line: { key: 'P22', label: 'JIS P22', mat: null, qty: 1000, status: 'quote' } },
    { op: 'add', line: { label: '41.5 × 2.8', mat: 'FKM', qty: 50, status: 'check' } },
  ]);
  const sent = base.map(l => l.id);
  const { sheet, touched } = applyOps(base, [{ op: 'set', ref: 1, mat: 'FKM' }, { op: 'remove', ref: 2 }], sent);
  assert.equal(sheet.length, 1);
  assert.equal(sheet[0].mat, 'FKM');
  assert.deepEqual(touched.map(t => t.kind), ['updated', 'removed']);
});

test('고객이 체크를 켜면 질문만 줄도 견적이 된다', () => {
  const sheet = sheetOf([{ op: 'add', line: { key: 'AS568-117', label: 'AS568-117', mat: null, qty: null, status: 'question' } }]);
  const next: InqLine[] = editLine(sheet, sheet[0].id, { on: true });
  assert.equal(next[0].status, 'quote');
});

test('규칙 기반 답변도 규격을 문의서에 담는다 — 재질·수량이 비어도', () => {
  const r = analyzeText('P22 견적', T.ko, false).resp;
  assert.equal(r.kind, 'advice');
  const ops = r.lines ?? respOps(r, null);
  assert.equal(ops.length, 1);
  const line = sheetOf(ops)[0];
  assert.deepEqual([line.key, line.mat, line.qty], ['P22', null, null]);
});

test('담당자 메일 — 견적 · 확인 · 질문만으로 나누고 빈 값은 «고객에게 확인»', () => {
  const lines = readTicketLines([
    { key: 'AS568-010', label: 'x', mat: 'NBR', qty: 500, status: 'quote', on: true },
    { key: 'P22', label: 'P22', mat: null, qty: 1000, status: 'quote', on: true },
    { label: '41.5 × 2.8', idmm: 41.5, wmm: 2.8, mat: 'FKM', qty: 50, status: 'check', on: true },
    { key: 'AS568-117', label: 'AS568-117', mat: 'HNBR', qty: null, status: 'question', on: false },
    { key: 'NOPE-1', label: '<script>', mat: 'XX', qty: -5, status: 'quote', on: true },
  ]);
  assert.equal(lines[0].label, 'AS568-010', '표준 규격 이름은 서버가 카탈로그로 다시 채운다');
  assert.equal(ticketTag(lines), '[견적 2 · 확인 2 · 질문 1] ');
  const text = ticketLinesText(lines);
  assert.match(text, /① 견적할 품목 \(2\)/);
  assert.match(text, /재질 미정 → 고객에게 확인/);
  assert.match(text, /③ 고객이 물어본 품목 — 견적 제외 \(1\)/);
  assert.ok(!/NBR · 1개/.test(text));
});

test('문의서 문구 — 18개 언어가 같은 키, 비어 있지 않음', () => {
  const keys = Object.keys(INQ_T.en).sort();
  for (const l of LANGS) {
    const t = INQ_T[l];
    assert.deepEqual(Object.keys(t).sort(), keys, l);
    for (const [k, v] of Object.entries(t)) if (typeof v === 'string') assert.ok(v.trim(), `${l}.${k}`);
    assert.ok(t.summary(2, 1, 1).trim(), l);
    assert.ok(t.sendTitle(3).trim() && t.sendTitle(0).trim(), l);
    assert.ok(!/\d+\s*(?:USD|\$|€|원|円|days?|일)\b/.test(t.next2 + t.next3), `${l} 가격·납기 숫자 금지`);
  }
});

test('모델의 형번 표기가 흔들려도 같은 규격 — 소수점 쉼표·공백·표준 이름', async () => {
  const { resolveRec } = await import('../lib/inquiryServer');
  assert.equal(resolveRec(['25×2,5'])?.key, resolveRec(['25×2.5'])?.key);
  assert.ok(resolveRec(['25×2.5']), '미터 25×2.5는 카탈로그에 있다');
  assert.equal(resolveRec(['ISO 3601 20x1.8'])?.key, resolveRec(['20×1.8'])?.key);
  assert.equal(resolveRec([undefined, 'O-Ring 25 x 2,5 FKM 50 Stk.'])?.key, resolveRec(['25×2.5'])?.key);
  assert.equal(resolveRec(['PX-77']), undefined, '없는 형번은 만들어 내지 않는다');
});

test('안전망 — AI가 품목을 안 담아도 고객 문장에서 담는다 (2026-11-29 실측)', async () => {
  const { textLines, fillMissing } = await import('../lib/inquiryText');
  const text = 'Angebot bitte: O-Ring AS568-214 FKM 500 Stk., JIS P22 NBR 1000 Stk. und 41,5 x 2,8 FKM 50 Stk.';
  assert.deepEqual(textLines(text).map(l => [l.label, l.mat, l.qty, l.status]), [
    ['AS568-214', 'FKM', 500, 'quote'], ['JIS P22', 'NBR', 1000, 'quote'], ['41.5 × 2.8', 'FKM', 50, 'check'],
  ]);
  assert.equal(textLines('AS568-117 für Heißwasser?')[0].status, 'question', '수량이 없으면 질문만');
  assert.deepEqual(textLines('What is your MOQ?'), []);
  // 이미 담긴 줄(이번 작업·현재 문의서)은 다시 담지 않는다
  const ops = fillMissing([{ op: 'add', line: { key: 'AS568-214', label: 'AS568-214', mat: 'FKM', qty: 500, status: 'quote' } }], text,
    [{ key: 'P22', label: 'JIS P22', mat: 'NBR', qty: 1000, status: 'quote', on: true }]);
  assert.deepEqual(ops.map(o => o.op === 'add' && o.line.label), ['AS568-214', '41.5 × 2.8']);
});

test('깔때기 — 주소에서 언어·페이지 종류', async () => {
  const { pathInfo } = await import('../lib/funnel');
  assert.deepEqual(pathInfo('/'), { lang: 'en', page: 'home' });
  assert.deepEqual(pathInfo('/de/o-ring/as568-214'), { lang: 'de', page: 'spec' });
  assert.deepEqual(pathInfo('/o-ring'), { lang: 'en', page: 'index' });
  assert.deepEqual(pathInfo('/zh-tw/guides/groove?x=1'), { lang: 'zh-tw', page: 'guide' });
  assert.deepEqual(pathInfo('/ja/tools/size-finder'), { lang: 'ja', page: 'tool' });
});

test('백업링은 오링 줄이 아니라 확인 줄 (2026-11-29 리허설)', async () => {
  const { aiOps } = await import('../lib/inquiryServer');
  const ops = aiOps([{ action: 'add', key: 'P22 挡圈', mat: 'PTFE', qty: 200 }, { action: 'add', key: 'P22', mat: 'HNBR', qty: 200 }], 0);
  assert.deepEqual(ops.map(o => o.op === 'add' && [o.line.label, o.line.key ?? null, o.line.status]), [['P22 挡圈', null, 'check'], ['JIS P22', 'P22', 'quote']]);
});

test('백업링은 PI에 O-ring으로 적지 않고 오링 무게도 붙이지 않는다', async () => {
  const { lineDesc } = await import('../lib/piPrefill');
  const { itemWeight } = await import('../lib/piWeight');
  const d = lineDesc({ label: 'AS568-214 Stützring', mat: 'PTFE', key: undefined, status: 'check' } as never);
  assert.ok(!d.startsWith('O-ring'), d);
  assert.equal(itemWeight(d, 500), null);
  assert.ok(itemWeight('O-ring AS568-214, FKM, ID 24.99 x CS 3.53 mm', 500));
});
