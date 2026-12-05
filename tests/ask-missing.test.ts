// 대표 결정(2026-11-03, 예외 없음): 규격 카드는 규격·재질·수량이 모두 있을 때만, 특수 재질은 사용 환경까지.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../lib/i18n';
import { analyzeText, askMissing, hasQty, toSpec } from '../lib/triage';
import { byKey } from '../lib/catalog/search';

const ko = T.ko;
const kind = (q: string) => analyzeText(q, ko, false).resp.kind;

test('재질·수량 중 하나라도 없으면 수량 1개여도 질문', () => {
  assert.equal(kind('P22 견적'), 'advice');
  assert.equal(kind('P22 NBR'), 'advice');
  assert.equal(kind('P22 100개'), 'advice');
  assert.equal(kind('P22 NBR 1개'), 'spec');
  assert.equal(kind('P22 NBR 20000개'), 'spec');
});

test('FFKM·FVMQ·PTFE는 재질·수량이 있어도 사용 환경부터', () => {
  assert.equal(kind('P22 FFKM 10개'), 'advice');
  assert.equal(kind('P22 PTFE 10개'), 'advice');
  assert.equal(kind('P22 FFKM 10개 CF4 플라즈마 200도'), 'spec');
});

test('질문에는 확인된 규격과 빠진 항목이 들어간다', () => {
  const r = askMissing(toSpec(byKey('P22')!), null, false, false, ko);
  assert.ok(r && r.kind === 'advice');
  assert.match(r.adv.tx, /P22/);
  assert.match(r.adv.tx, /재질/);
  assert.match(r.adv.tx, /수량/);
});

test('수량 단어가 앞에 오는 표기도 수량으로 본다', () => {
  assert.equal(hasQty('Need pricing on P10, FKM, qty 25'), true);
  assert.equal(hasQty('Quantity: 300'), true);
  assert.equal(hasQty('quality NBR'), false);
});

test('18개 언어 모두 질문 문구가 있다', () => {
  for (const [lang, d] of Object.entries(T)) {
    for (const k of ['found', 'need', 'mat', 'qty', 'env'] as const) assert.ok(d.askInfo[k], `${lang}.${k}`);
  }
});
