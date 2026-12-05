// 회신 뒤 자동 챙기기 — 팔로업·유효기간·답장 짝 맞추기·선적 서류 (2026-11-29 대표 결정 «전부 자동으로»)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dueFollow, expiryOf, isStaleNew, markDone } from '../lib/followup';
import { matchInquiry, stripQuoted, type InMail } from '../lib/inbox';
import type { Inquiry } from '../lib/inquiries';
import { buildShipPdf, hsGuess } from '../lib/shipDocs';

const D = 86400_000;
const t0 = Date.parse('2026-11-01T00:00:00Z');
const at = (d: number) => new Date(t0 + d * D);
const inq = (p: Partial<Inquiry> = {}): Inquiry => ({
  no: 'OR-20261101-AB12', ts: at(0).toISOString(), lang: 'de', lang_name: 'Deutsch', country: 'DE',
  form: { company: 'ACME GmbH', name: 'Max', email: 'max@acme.de', phone: '', pref: '' },
  context: { query: '', why: '', draft: '', thread: '' }, files: [], status: 'replied', updatedAt: '',
  quote: { items: [{ desc: 'O-ring AS568-214, FKM, ID 24.99 x CS 3.53 mm', qty: 500, price: 0.5 }], leadTime: '', note: '', validDays: 30, currency: 'USD' },
  sent: [{ at: at(0).toISOString(), subject: 'Quotation', piNo: 'PI-20261101-AB12', to: 'max@acme.de', messageId: '<m1@gmail.com>' }],
  ...p,
});

test('팔로업 — 3일째 1차, 7일째 2차, 답장하면 멈춤, 수주·보류는 안 함', () => {
  assert.equal(dueFollow(inq(), at(2)), null);
  assert.equal(dueFollow(inq(), at(3)), 'nudge1');
  assert.equal(dueFollow(inq({ followDone: ['nudge1'] }), at(5)), null);
  const after1 = inq({ followDone: ['nudge1'], sent: [...inq().sent!, { at: at(3).toISOString(), subject: 'Re', piNo: '', to: '', kind: 'nudge1' }] });
  assert.equal(dueFollow(after1, at(7)), 'nudge2');
  assert.equal(dueFollow(inq({ replies: [{ id: 'x', at: at(1).toISOString(), from: 'max@acme.de', subject: 'Re', text: 'ok' }] }), at(4)), null);
  assert.equal(dueFollow(inq({ status: 'won' }), at(4)), null);
  assert.equal(dueFollow(inq({ test: true }), at(4)), null);
});

test('유효기간 — 5일 전 «곧 만료», 지나면 «만료», 겹치면 하나로', () => {
  assert.equal(expiryOf(inq(), at(20))?.state, 'ok');
  assert.equal(expiryOf(inq(), at(26))?.state, 'expiring');
  assert.equal(dueFollow(inq({ followDone: ['nudge1', 'nudge2'] }), at(26)), 'expiring');
  assert.equal(dueFollow(inq(), at(31)), 'expired');
  assert.deepEqual(markDone([], 'expired'), ['nudge1', 'nudge2', 'expiring', 'expired']);
  assert.equal(dueFollow(inq({ followDone: markDone([], 'expired') }), at(40)), null);
});

test('24시간 넘은 새 문의', () => {
  assert.ok(isStaleNew(inq({ status: 'new' }), at(1.5)));
  assert.ok(!isStaleNew(inq({ status: 'new' }), at(0.5)));
  assert.ok(!isStaleNew(inq({ status: 'drafting' }), at(3)));
});

test('고객 답장 짝 맞추기 — Message-ID · PI 번호 · 보낸 주소', () => {
  const list = [inq(), inq({ no: 'OR-20261105-ZZ99', form: { ...inq().form, email: 'li@corp.tw' }, sent: [{ at: at(4).toISOString(), subject: 'Q', piNo: 'PI-20261105-ZZ99', to: 'li@corp.tw' }] })];
  const m = (p: Partial<InMail>): InMail => ({ id: '<r@x>', at: at(5).toISOString(), from: 'other@x.com', subject: 'Hello', text: '', refs: [], ...p });
  assert.equal(matchInquiry(m({ inReplyTo: '<m1@gmail.com>' }), list), 'OR-20261101-AB12');
  assert.equal(matchInquiry(m({ subject: 'Re: PI-20261105-ZZ99 order' }), list), 'OR-20261105-ZZ99');
  assert.equal(matchInquiry(m({ from: 'LI@corp.tw' }), list), 'OR-20261105-ZZ99');
  assert.equal(matchInquiry(m({}), list), null, '모르는 메일은 붙이지 않는다');
  assert.equal(stripQuoted('We will order.\nThanks\n\nOn Mon, 3 Nov 2026 Team wrote:\n> old'), 'We will order.\nThanks');
});

test('선적 서류 — HS 코드 제안, CI·PL PDF가 만들어진다', async () => {
  assert.equal(hsGuess(inq().quote), '4016.93');
  assert.equal(hsGuess({ ...inq().quote!, items: [{ desc: 'O-ring P22, PTFE', qty: 1, price: 1 }] }), '3926.90');
  const ship = { cartons: 1, grossKg: 1.2, dims: '30x20x15 cm', shipDate: '2026-11-20', hs: '4016.93', marks: '', at: '' };
  for (const k of ['ci', 'pl'] as const) {
    const pdf = await buildShipPdf(k, inq(), inq().quote!, ship);
    assert.ok(pdf.length > 3000 && Buffer.from(pdf.slice(0, 5)).toString() === '%PDF-', k);
  }
});
