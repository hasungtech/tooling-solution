// 점검용 문의 한 건 — 실측(OR-20261129-JDSC)과 같은 모양: 견적 2 · 확인 1 · 질문만 1
import { getInquiry, saveInquiry, updateInquiry } from '../../lib/inquiries';
import { readTicketLines } from '../../lib/inquiryServer';

export const NO = 'OR-20261129-E2E1';
(async () => {
  if (process.argv[2] === 'reply') {
    // 고객 답장 한 통 (메일함 읽기는 실서비스 점검이 맡는다 — 여기선 붙은 상태부터)
    const q = await getInquiry(NO);
    await updateInquiry(NO, { replies: [...(q?.replies ?? []), { id: '<r1@example.com>', at: new Date().toISOString(), from: 'buyer@example.com', subject: 'Re: Angebot PI-20261129-E2E1', text: 'Please change P22 to 2000 pcs, drop item 3, and add AS568-117 EPDM 200 pcs.', summaryKo: '수량 변경·추가 요청', intent: 'change', suggest: 'drafting', todoKo: [] }] });
    return console.log('reply added');
  }
  const now = new Date().toISOString();
  await saveInquiry({
    no: NO, ts: now, lang: 'de', lang_name: 'Deutsch', country: 'DE',
    form: { company: 'E2E GmbH', name: 'Test Buyer', email: 'buyer@example.com', phone: '', pref: 'email' },
    context: { query: 'Angebot bitte', why: '', draft: '', thread: '고객: Angebot bitte: AS568-214 FKM 500, P22 NBR 1000, 41,5 x 2,8 FKM 50\nAI: ok\n고객: AS568-117 Heißwasser?\nAI: EPDM' },
    files: [], status: 'new', updatedAt: now,
    lines: readTicketLines([
      { key: 'AS568-214', label: 'x', mat: 'FKM', qty: 500, status: 'quote', on: true },
      { key: 'P22', label: 'P22', mat: 'NBR', qty: 1000, status: 'quote', on: true },
      { label: '41.5 × 2.8', idmm: 41.5, wmm: 2.8, mat: 'FKM', qty: 50, status: 'check', on: true },
      { key: 'AS568-117', label: 'AS568-117', mat: null, qty: null, status: 'question', on: false },
    ]),
  });
  console.log('seeded', NO);
})();
