// 관리자 흐름 점검용 가짜 서비스 (비밀번호·실서비스 없이) — Upstash(파이프라인) · Anthropic(messages) · SMTP
// 실제 Gmail·AI 연결은 매일 09:07 자동 점검(lib/ops.ts)이 실서비스로 확인한다.
import http from 'node:http';
import net from 'node:net';

export const sentMail = [];
export const aiCalls = [];

const AI = [
  [/update an O-ring quotation/, () => ({ items: [{ from: 1, desc: 'O-ring AS568-214, FKM', qty: 500 }, { from: 2, desc: 'O-ring JIS P22, NBR', qty: 2000 }, { from: null, desc: 'O-ring AS568-117, EPDM', qty: 200 }], changes_ko: ['P22 수량 1000 → 2000', '3번 비표준 줄 삭제', 'AS568-117 EPDM 200개 추가'] })],
  [/follow-up emails/, () => ({ subject: 'Re: Angebot', body: 'Guten Tag, ...', ko_subject: '팔로업', ko_body: '안녕하세요 ...' })],
  [/triage a customer's email/, () => ({ summary_ko: '수량 변경과 품목 추가 요청', intent: 'change', suggest: 'drafting', todo_ko: ['수정 견적'] })],
  [/quotation engineer/, () => ({ subject: 'Ihr Angebot', body: 'Sehr geehrte Damen und Herren, ...', ko_subject: '견적', ko_body: '안녕하세요 ...' })],
];

export function startMocks({ http: hp = 4999, smtp: sp = 2525 } = {}) {
  const db = new Map(); const z = new Map();
  const h = http.createServer((req, res) => {
    let b = ''; req.on('data', c => (b += c)); req.on('end', () => {
      res.setHeader('content-type', 'application/json');
      if (req.url.startsWith('/pipeline')) {
        return res.end(JSON.stringify(JSON.parse(b).map(([cmd, ...a]) => {
          cmd = cmd.toUpperCase();
          if (cmd === 'SET') { if (a.includes('NX') && db.has(a[0])) return { result: null }; db.set(a[0], a[1]); return { result: 'OK' }; }
          if (cmd === 'GET') return { result: db.get(a[0]) ?? null };
          if (cmd === 'ZADD') { z.set(a[2], Number(a[1])); return { result: 1 }; }
          if (cmd === 'ZREVRANGE') return { result: [...z.entries()].sort((x, y) => y[1] - x[1]).map(x => x[0]) };
          if (cmd === 'HINCRBY') { const h = db.get(a[0]) ?? {}; h[a[1]] = (h[a[1]] ?? 0) + Number(a[2]); db.set(a[0], h); return { result: h[a[1]] }; }
          if (cmd === 'HGETALL') { const h = db.get(a[0]); return { result: h && typeof h === 'object' ? Object.entries(h).flatMap(([k, v]) => [k, String(v)]) : [] }; }
          if (cmd === 'INCR' || cmd === 'INCRBY') { const v = Number(db.get(a[0]) ?? 0) + Number(a[1] ?? 1); db.set(a[0], String(v)); return { result: v }; }
          return { result: null };
        })));
      }
      if (req.url.includes('/v1/messages')) {
        const j = JSON.parse(b);
        const sys = typeof j.system === 'string' ? j.system : JSON.stringify(j.system);
        const hit = AI.find(([re]) => re.test(sys));
        aiCalls.push({ kind: hit ? String(hit[0]) : 'other', user: JSON.stringify(j.messages) });
        const text = JSON.stringify(hit ? hit[1]() : {});
        return res.end(JSON.stringify({ id: 'm', type: 'message', role: 'assistant', model: j.model, stop_reason: 'end_turn', content: [{ type: 'text', text }], usage: { input_tokens: 1, output_tokens: 1 } }));
      }
      res.statusCode = 404; res.end('{}');
    });
  }).listen(hp);
  const s = net.createServer(sock => {
    sock.write('220 fake\r\n'); let data = false, buf = '', msg = '';
    sock.on('data', d => { buf += d; let i;
      while ((i = buf.indexOf('\r\n')) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 2);
        if (data) { if (line === '.') { data = false; sentMail.push(msg); msg = ''; sock.write('250 ok\r\n'); } else msg += line + '\n'; continue; }
        const c = line.slice(0, 4).toUpperCase();
        if (c === 'EHLO') sock.write('250-fake\r\n250 AUTH PLAIN LOGIN\r\n');
        else if (c === 'AUTH') sock.write('235 ok\r\n');
        else if (c === 'DATA') { data = true; sock.write('354 go\r\n'); }
        else if (c === 'QUIT') { sock.write('221 bye\r\n'); sock.end(); }
        else sock.write('250 ok\r\n'); } });
  }).listen(sp);
  return () => { h.close(); s.close(); };
}
