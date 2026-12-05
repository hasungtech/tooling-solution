// 답변 정책 2차 검사 · 로그 마스킹.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { maskPII, policyViolation } from '../lib/policy';

test('금액·납기 숫자를 잡는다', () => {
  for (const s of ['Unit price is $0.12 per piece.', 'P22 NBR은 개당 120원입니다.', 'Preis: 0,15 € pro Stück', '单价 ¥1.2', 'Lead time is 2-3 weeks.', '납기는 7일입니다.', 'Lieferzeit ca. 10 Tage']) {
    assert.ok(policyViolation(s), s);
  }
});

test('정상 답변은 통과', () => {
  for (const s of [
    'Confirmed «AS568-214». If the quantity and compound are right, press Request quote.',
    'One «P22» in NBR weighs about «0.43 g».',
    'EPDM은 3원 공중합체로 증기에 강합니다.',
    'Defective parts are replaced free of charge if reported within 7 days of receipt.',
    'FKM up to ~200 °C; above 250 °C, FFKM.',
    '가격과 납기는 담당자가 확인해 회신드립니다.',
  ]) {
    assert.equal(policyViolation(s), null, s);
  }
});

test('개인정보 마스킹', () => {
  assert.equal(maskPII('mail me at kim@acme.co.kr or +82 10-1234-5678'), 'mail me at [email] or [phone]');
  assert.equal(maskPII('see www.example.com/x'), 'see [url]');
  assert.equal(maskPII('P22 NBR 1000 pcs, ID 21.7'), 'P22 NBR 1000 pcs, ID 21.7');
});
