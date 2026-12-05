import { test } from 'node:test';
import assert from 'node:assert/strict';
import { money, needsRate, piQuote, quoteTotal } from '../lib/pi';
import type { Quote } from '../lib/inquiries';

const q = (o: Partial<Quote>): Quote => ({ items: [{ desc: 'O-ring', qty: 100, price: 2500 }], leadTime: '', note: '', validDays: 30, currency: 'USD', base: 'KRW', ...o });

test('원화 단가 → 적용 환율로 PI 통화 환산', () => {
  const p = piQuote(q({ rate: 1380 }));
  assert.equal(p.items[0].price, 1.81); // 2500 / 1380 = 1.8116 → 1.81
  assert.equal(quoteTotal(p), 181);
  assert.equal(piQuote(q({ currency: 'JPY', rate: 9.2 })).items[0].price, 272); // 엔화는 정수
  assert.equal(piQuote(q({ currency: 'KRW' })).items[0].price, 2500);
});

test('환율 없으면 막고, 예전 견적(base 없음)은 그대로', () => {
  assert.equal(needsRate(q({})), true);
  assert.equal(needsRate(q({ currency: 'KRW' })), false);
  const legacy = { ...q({}), base: undefined };
  assert.equal(needsRate(legacy), false);
  assert.equal(piQuote(legacy).items[0].price, 2500);
});

test('통화별 자릿수', () => {
  assert.equal(money(1234.5, 'KRW'), '1,235');
  assert.equal(money(1234.5, 'JPY'), '1,235');
  assert.equal(money(1234.5, 'EUR'), '1,234.50');
});

test('인도 조건 — 비우면 EXW Busan, 적으면 PI·서류에 그대로', async () => {
  const { incotermOf } = await import('../lib/inquiries');
  assert.deepEqual(incotermOf({}), { full: 'EXW Busan, Korea', short: 'EXW', isDefault: true });
  assert.deepEqual(incotermOf({ incoterm: 'DAP Hamburg, Germany' }), { full: 'DAP Hamburg, Germany', short: 'DAP', isDefault: false });
  assert.equal(incotermOf({ incoterm: 'cif Ho Chi Minh port' }).short, 'CIF');
});

test('운임 줄은 무게·수량 합계에서 빠진다', async () => {
  const { quoteWeight, isCharge } = await import('../lib/piWeight');
  assert.ok(isCharge('Freight DHL to Hamburg') && isCharge('운송비 (DHL)') && !isCharge('O-ring AS568-214, FKM'));
  const w = quoteWeight([{ desc: 'O-ring AS568-214, FKM, ID 24.99 x CS 3.53 mm', qty: 500 }, { desc: 'Freight DHL', qty: 1 }]);
  assert.equal(w.unknown, 0);
});

test('입금 계좌 — 원화 PI는 원화 계좌, 외화 PI는 외화 계좌', async () => {
  const { bankLines } = await import('../lib/pi');
  const keep = { ...process.env };
  Object.assign(process.env, { PI_BANK_BENEFICIARY: 'B', PI_BANK_ACCOUNT: 'FX-1', PI_BANK_ACCOUNT_KRW: 'KRW-1' });
  assert.ok(bankLines('USD').includes('Account No.: FX-1'));
  assert.ok(bankLines('JPY').includes('Account No.: FX-1'));
  assert.ok(bankLines('KRW').includes('Account No.: KRW-1'));
  delete process.env.PI_BANK_ACCOUNT_KRW;
  assert.ok(bankLines('KRW').includes('Account No.: FX-1'), '원화 계좌가 없으면 외화 계좌');
  process.env = keep;
});
