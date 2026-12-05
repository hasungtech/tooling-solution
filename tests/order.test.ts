// 주문 방법 페이지 (/guides/ordering) — 18개 언어, 검색 결과 길이, 사실은 FACTS·카탈로그 자리표시로만, 가격·납기 숫자 없음
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ORDER_T } from '../lib/orderI18n';
import { LANGS } from '../lib/i18n';
import { FACTS } from '../lib/facts';
import { CATALOG_COUNT } from '../lib/catalog/data';
import { fmt } from '../lib/hub';

const v = { n: FACTS.materialCount, moq: FACTS.moq, count: CATALOG_COUNT.toLocaleString('en-US'), parent: FACTS.parent, incoterm: FACTS.incoterm, days: FACTS.defectDays, email: FACTS.email, start: FACTS.bizStart, end: FACTS.bizEnd };

test('주문 방법 — 18개 언어 모두, 제목 70자·설명 200자 이내, 자리표시 다 채워짐', () => {
  for (const l of LANGS) {
    const o = ORDER_T[l];
    assert.ok(o, l);
    assert.ok(fmt(o.metaTitle, v).length <= 70, `${l} 제목 ${fmt(o.metaTitle, v).length}`);
    assert.ok(fmt(o.metaDesc, v).length <= 200, `${l} 설명 ${fmt(o.metaDesc, v).length}`);
    assert.equal(o.steps.length, 5, l);
    assert.equal(o.returns.length, 3, l);
    assert.equal(o.faq.length, 4, l);
    const all = JSON.stringify(o);
    assert.doesNotMatch(fmt(all, v), /\{[a-z]+\}/, `${l} 빈 자리표시`);
  }
});

test('주문 방법 — 가격·통화·FLUVION 없음, 숫자는 규격명·자리표시뿐, 한국어 단면 치수는 «두께»', () => {
  for (const l of LANGS) {
    const o = ORDER_T[l];
    const raw = [o.nav, o.metaTitle, o.metaDesc, o.h1, o.lead, o.stepsH, ...o.steps.flat(), o.returnsH, ...o.returns, o.contactH, o.contact, o.reply, o.faqH, ...o.faq.flat(), o.cta].join('\n');
    assert.doesNotMatch(raw, /FLUVION|[$€£¥₩]|\b(USD|EUR|KRW)\b/, l);
    // 허용: 규격명, 자리표시(시각 :00 포함), 단계 수(5)
    const digits = raw.replace(new RegExp(`(?<!\\d)${o.steps.length}(?!\\d)`, 'g'), '').replace(/AS568|ISO 3601|JIS B 2401|T\/T|\{[a-z]+\}[:.]00|\{[a-z]+\}/g, '').match(/\d/g);
    assert.equal(digits, null, `${l} 손으로 쓴 숫자`);
  }
  assert.match(JSON.stringify(ORDER_T.ko), /두께/);
  assert.doesNotMatch(JSON.stringify(ORDER_T.ko), /단면|선경/);
});
