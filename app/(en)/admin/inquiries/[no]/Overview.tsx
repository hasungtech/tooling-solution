// 문의 상세 맨 위 «현황판» — 관리자가 ① 지금 어디까지 왔는지 ② 상담 내용이 품목에 제대로 담겼는지 ③ 다음에 무엇을 할지를 한눈에.
// 2026-11-29 대표 요청: AI 검토가 긴 글로 이어져 보기 불편 → 구획을 나눠 표·체크리스트·접는 상세로.
// 데이터: 접수 때 저장한 문의서 줄(lines) · 규칙 확인 목록(checks) · AI 전수 검토(review). 생략 없이 전부 보이되, 기본은 요약, 상세는 펼쳐서.
import type { Inquiry } from '@/lib/inquiries';
import type { ReviewItem, ReviewPoint } from '@/lib/reviewAI';
import { btn, card, small, td, th, kst } from '../../ui';

const C = { warn: '#9a6700', warnBg: '#fffaeb', warnLine: '#fedf89', ok: '#22663d', okBg: '#eaf5ee', blue: '#1a56db', blueBg: '#eef4ff', mute: '#5b6372', line: '#e3e6ec' };
const chip = (bg: string, fg: string): React.CSSProperties => ({ display: 'inline-block', fontSize: 12, fontWeight: 700, borderRadius: 999, padding: '2px 9px', background: bg, color: fg, whiteSpace: 'nowrap' });
const strip = (s: string) => s.replace(/^\s*\d+[.)]\s+/, '').trim();

/** 진행 단계 — 상태·견적·발송 기록으로 */
function stageOf(q: Inquiry): number {
  if (q.status === 'won') return 4;
  // 담당자가 «회신 완료»로 바꿨으면 발송 기록이 없어도(메일을 사이트 밖에서 보낸 경우) 회신 단계 (2026-12-02)
  if (q.status === 'replied' || q.sent?.some(s => !s.kind)) return 3;
  if (q.quote?.items.length) return 2;
  if (q.status !== 'new') return 1;
  return 0;
}
const STAGES = ['접수', '내용 확인', '견적 입력', '회신·PI 발송', '수주'];

/** 문의서 줄과 AI 품목 정리를 잇는다 — 수가 같으면 순서대로, 아니면 이름으로 */
function matchItems(labels: string[], items: ReviewItem[]): (ReviewItem | undefined)[] {
  if (items.length === labels.length) return items;
  const norm = (s: string) => s.toLowerCase().replace(/[\s×x*]/g, '');
  return labels.map(l => items.find(it => norm(it.name).includes(norm(l))));
}

function Point({ p, tone }: { p: ReviewPoint; tone?: 'warn' }) {
  return (
    <details style={{ borderTop: `1px solid ${C.line}`, padding: '7px 0' }}>
      <summary style={{ cursor: 'pointer', fontSize: 14, listStyle: 'none', display: 'flex', gap: 8, alignItems: 'baseline' }}>
        <span style={{ color: tone === 'warn' ? C.warn : C.mute }}>☐</span>
        <span><b>{strip(p.topic) || '확인'}</b> <span style={{ color: '#1a1f2b' }}>— {p.detail.length > 90 ? p.detail.slice(0, 90) + '…' : p.detail}</span></span>
      </summary>
      <div style={{ margin: '6px 0 2px 22px', fontSize: 13.5, lineHeight: 1.6 }}>
        {p.detail.length > 90 && <div>{p.detail}</div>}
        {p.quote && <div style={{ ...small, fontStyle: 'italic', marginTop: 4 }}>근거: “{p.quote}”</div>}
      </div>
    </details>
  );
}

export default function Overview({ q, reviewAction }: { q: Inquiry; reviewAction: (f: FormData) => Promise<void> }) {
  const r = q.review;
  const lines = q.lines ?? [];
  const stage = stageOf(q);
  const quoteLines = lines.filter(l => l.on && l.status !== 'question');
  const nCheck = lines.filter(l => l.on && l.status === 'check').length;
  const nAsk = lines.filter(l => !l.on || l.status === 'question').length;
  const ruleChecks = q.checks ?? [];
  const aiChecks = r?.checks ?? [];
  const unanswered = r?.unanswered ?? [];
  const toDo = ruleChecks.length + aiChecks.length + unanswered.length;
  const matched = r ? matchItems(lines.map(l => l.label), r.items) : [];
  const extraItems = r ? r.items.filter(it => !matched.includes(it)) : [];
  const overview = r?.overview ?? '';
  const firstSentence = overview.split(/(?<=[.!?。])\s+/)[0] ?? '';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 14 }}>
      {/* ① 현황 — 단계 + 숫자 */}
      <section style={{ ...card, background: '#fff' }}>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          {STAGES.map((s, i) => (
            <span key={s} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 13, fontWeight: i === stage ? 700 : 500, padding: '4px 10px', borderRadius: 999, background: i < stage ? C.okBg : i === stage ? '#1a1f2b' : '#f1f2f4', color: i < stage ? C.ok : i === stage ? '#fff' : C.mute }}>
                {i < stage ? '✓ ' : ''}{s}
              </span>
              {i < STAGES.length - 1 && <span style={{ color: '#c4c8cf' }}>›</span>}
            </span>
          ))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(150px, 100%), 1fr))', gap: 8, marginTop: 12 }}>
          {[
            ['견적 품목', `${quoteLines.length}`, nCheck ? `확인 필요 ${nCheck}` : '', nCheck ? C.warn : C.mute],
            ['질문만', `${nAsk}`, '견적 제외', C.mute],
            ['할 일', `${toDo}`, toDo ? '아래 체크리스트' : '없음', toDo ? C.warn : C.ok],
            ['고객', q.lang_name || q.lang, q.form.company || q.form.name, C.mute],
          ].map(([k, v, sub, col]) => (
            <div key={k} style={{ border: `1px solid ${C.line}`, borderRadius: 8, padding: '8px 10px' }}>
              <div style={small}>{k}</div>
              <div style={{ fontSize: 20, fontWeight: 700, lineHeight: 1.2, overflowWrap: 'anywhere' }}>{v}</div>
              {sub && <div style={{ fontSize: 12, color: col }}>{sub}</div>}
            </div>
          ))}
        </div>
        {firstSentence && (
          <details style={{ marginTop: 10 }}>
            <summary style={{ cursor: 'pointer', fontSize: 14 }}><b>AI 한 줄 요약</b> — {firstSentence}</summary>
            <p style={{ margin: '6px 0 0', fontSize: 13.5, lineHeight: 1.65, color: '#1a1f2b' }}>{overview}</p>
          </details>
        )}
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(420px, 100%), 1fr))', gap: 12, alignItems: 'start' }}>
        {/* ② 다음 할 일 — 규칙 + AI + 미답 질문 */}
        <section style={{ ...card, background: C.warnBg, borderColor: C.warnLine }}>
          <h2 style={{ fontSize: 15, margin: '0 0 4px', color: '#7a4b00' }}>⚠ 견적 전에 할 일 ({toDo})</h2>
          <div style={{ ...small, marginBottom: 6 }}>눌러서 근거(고객 원문)를 볼 수 있어요. 고객에게 물을 것은 «② 회신 메일» 한국어 칸에 적으세요.</div>
          {toDo === 0 && <div style={{ fontSize: 14, color: C.ok }}>✓ 빠진 정보 없음 — 단가를 넣고 회신하면 돼요.</div>}
          {ruleChecks.length > 0 && <div style={{ fontSize: 12.5, fontWeight: 700, color: C.mute, margin: '6px 0 2px' }}>문의서 빈칸</div>}
          {ruleChecks.map(c => <div key={c} style={{ borderTop: `1px solid ${C.line}`, padding: '7px 0', fontSize: 14 }}><span style={{ color: C.warn }}>☐</span> {c}</div>)}
          {aiChecks.length > 0 && <div style={{ fontSize: 12.5, fontWeight: 700, color: C.mute, margin: '10px 0 2px' }}>확인·판단할 것 (AI)</div>}
          {aiChecks.map((p, i) => <Point key={i} p={p} tone="warn" />)}
          {unanswered.length > 0 && <div style={{ fontSize: 12.5, fontWeight: 700, color: C.mute, margin: '10px 0 2px' }}>고객 질문 중 답할 것</div>}
          {unanswered.map((p, i) => <Point key={i} p={p} tone="warn" />)}
        </section>

        {/* ③ 상담 반영 확인 — 품목 외 요구 + AI가 한 안내 */}
        <section style={{ ...card, background: '#fff' }}>
          <h2 style={{ fontSize: 15, margin: '0 0 4px' }}>상담 반영 확인</h2>
          <div style={{ ...small, marginBottom: 6 }}>고객이 요구한 것이 견적에 들어갔는지, AI가 고객에게 한 말이 맞는지 확인하세요.</div>
          {!r && <div style={small}>AI 검토가 아직 없어요.</div>}
          {r && r.requests.length === 0 && r.aiSaid.length === 0 && <div style={small}>품목 외 요구나 따로 확인할 AI 안내가 없어요.</div>}
          {r && r.requests.length > 0 && <div style={{ fontSize: 12.5, fontWeight: 700, color: C.mute, margin: '6px 0 2px' }}>고객 요구 (인도 조건·인증·포장 등)</div>}
          {r?.requests.map((p, i) => <Point key={i} p={p} />)}
          {r && r.aiSaid.length > 0 && <div style={{ fontSize: 12.5, fontWeight: 700, color: C.mute, margin: '10px 0 2px' }}>AI가 고객에게 한 안내</div>}
          {r?.aiSaid.map((p, i) => <Point key={i} p={p} />)}
          {r && r.files.length > 0 && <div style={{ fontSize: 13, marginTop: 8 }}>📎 {r.files.join(' · ')}</div>}
        </section>
      </div>

      {/* ④ 품목 현황표 — 문의서 줄 + AI 품목 정리(펼침) */}
      {lines.length > 0 && (
        <section style={{ ...card, background: '#fff' }}>
          <h2 style={{ fontSize: 15, margin: '0 0 8px' }}>품목 현황 ({lines.length}) <span style={{ ...small, fontWeight: 400 }}>· 줄을 누르면 상담에서 나온 내용이 펼쳐져요</span></h2>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ borderCollapse: 'collapse', width: '100%', minWidth: 640 }}>
              <thead><tr><th style={th}>#</th><th style={th}>품목</th><th style={th}>내경 × 두께</th><th style={th}>재질</th><th style={th}>수량</th><th style={th}>구분</th><th style={th}>확인</th></tr></thead>
              <tbody>
                {lines.map((l, i) => {
                  const it = matched[i];
                  const ask = !l.on || l.status === 'question';
                  const open = (it?.open ?? []).length;
                  const miss = (v: unknown) => <span style={{ color: C.warn }}>{v == null ? '미정' : ''}</span>;
                  return (
                    <tr key={i} style={{ opacity: ask ? 0.6 : 1 }}>
                      <td style={{ ...td, ...small }}>{i + 1}</td>
                      <td style={{ ...td, minWidth: 220 }}>
                        {it ? (
                          <details>
                            <summary style={{ cursor: 'pointer' }}><b>{l.label}</b>{l.std ? <span style={small}> · {l.std}</span> : null}</summary>
                            <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: 13 }}>{it.facts.map((x, j) => <li key={j}>{x}</li>)}</ul>
                            {open > 0 && <div style={{ marginTop: 4, fontSize: 13, color: C.warn }}>{it.open.map((x, j) => <div key={j}>☐ {x}</div>)}</div>}
                          </details>
                        ) : (
                          <><b>{l.label}</b>{l.std ? <span style={small}> · {l.std}</span> : null}</>
                        )}
                      </td>
                      <td style={td}>{l.idmm != null && l.wmm != null ? `${l.idmm} × ${l.wmm}` : <span style={{ color: C.warn }}>미확인</span>}</td>
                      <td style={td}>{l.mat ?? miss(null)}</td>
                      <td style={td}>{l.qty != null ? l.qty.toLocaleString('en-US') : miss(null)}</td>
                      <td style={td}>{ask ? <span style={chip('#f1f2f4', C.mute)}>질문만</span> : l.status === 'check' ? <span style={chip(C.warnBg, C.warn)}>확인 필요</span> : <span style={chip(C.okBg, C.ok)}>견적</span>}</td>
                      <td style={td}>{open ? <span style={chip(C.warnBg, C.warn)}>{open}건</span> : <span style={{ ...small, color: C.ok }}>—</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {extraItems.length > 0 && (
            <details style={{ marginTop: 8 }}>
              <summary style={{ cursor: 'pointer', fontSize: 13.5 }}>문의서에 없는 품목 이야기 ({extraItems.length})</summary>
              {extraItems.map((it, i) => (
                <div key={i} style={{ fontSize: 13, marginTop: 6 }}><b>{strip(it.name)}</b><ul style={{ margin: '2px 0 0', paddingLeft: 18 }}>{it.facts.map((x, j) => <li key={j}>{x}</li>)}</ul></div>
              ))}
            </details>
          )}
        </section>
      )}

      {/* AI 검토 상태 */}
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', ...small }}>
        {r ? <span>AI 검토: {kst(r.at)} (한국) · 참고용, 판단은 담당자 · 같은 내용이 알림 메일 «Re:»로도 갔어요</span>
          : <span>{q.reviewError ? `AI 검토를 만들지 못했어요 (${q.reviewError}).` : 'AI 검토는 접수 1~2분 뒤 자동으로 생겨요.'}</span>}
        <form action={reviewAction}><input type="hidden" name="no" value={q.no} /><button type="submit" style={{ ...btn, padding: '5px 12px', fontSize: 13 }}>{r ? 'AI 검토 다시 만들기' : 'AI 검토 만들기'}</button></form>
      </div>
    </div>
  );
}
