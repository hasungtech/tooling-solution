'use client';

// 제품 상세 전체화면 (2026-12-05 대표 결재: 홈페이지 톤 · 55개 시리즈 전 품번 · 가격 없음 · 경쟁사명 없음)
// 홈 «공구로 찾기» 카드나 «전체 규격표» 링크를 누르면 열린다. 홈 디자인(HTML)은 건드리지 않고 클릭만 가로챈다.
// 데이터는 /api/series(목록) · /api/series/<시리즈>(품번) — 빌드 때 고정 파일로 만들어지므로 품번이 늘면 다음 배포에 자동 반영.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SERIES_IMAGE } from '@/lib/catalog/images';
import { DIM_OVERRIDE } from '@/lib/catalog/series';
import { addToSheet } from '@/lib/inquiryStore';
import type { Lang } from '@/lib/i18n';
import s from './productViewer.module.css';

type Row = [string, number, number, number, number, number, number, number, string, string, number];
interface Meta { std: string; family: string; name: string; use: string; groups: string; en: string; count: number }
interface R { no: string; d: number; w: number; l: number; sh: number; f: number; xd: number; c: boolean; shape: string; note: string; v: string; inch: boolean }

type L4 = 'ko' | 'en' | 'ja' | 'zh';
const T = {
  ko: { fam: { D: '드릴', E: '엔드밀', R: '리머', T: '탭' }, parts: '품번', close: '닫기', all: '전체 카탈로그 PDF', series: '시리즈', mat: '적용 소재 · ISO 513', pick: '품번 선택', dia: '지름', type: '타입', mm: 'mm', inch: '인치', direct: '지름 직접 입력 (mm)', chosen: '선택 품번', add: '＋ 견적 담기', seriesPdf: '이 시리즈 사이즈표 PDF', l1: '유효장', l: '전장', shank: '생크', flutes: '날 수', cool: '냉각', oil: '오일홀', dry: '일반', remark: '비고', range: '지름 범위', types: '타입 수', cover: '세계 표준 사이즈 범위 커버리지', sameDia: '같은 지름', allSize: '이 타입 전 사이즈', added: '문의서에 담았습니다', loading: '불러오는 중…', refNote: '치수는 규격 기준 참고치입니다. 주문 전 담당자가 도면과 대조해 확정합니다.', noPrice: '가격은 수량·사양에 맞춰 견적으로 회신합니다.', apply: '적용', fl: '날', grp: { P: '일반강', M: '스테인리스', K: '주철', N: '비철', S: '내열합금', H: '고경도강' } },
  en: { fam: { D: 'Drill', E: 'End mill', R: 'Reamer', T: 'Tap' }, parts: 'part numbers', close: 'Close', all: 'Full catalog PDF', series: 'Series', mat: 'Work material · ISO 513', pick: 'Choose part', dia: 'Diameter', type: 'Type', mm: 'mm', inch: 'inch', direct: 'Enter diameter (mm)', chosen: 'Selected part', add: '＋ Add to quote', seriesPdf: 'Size table PDF for this series', l1: 'Flute length', l: 'Overall length', shank: 'Shank', flutes: 'Flutes', cool: 'Coolant', oil: 'Through-coolant', dry: 'External', remark: 'Note', range: 'Diameter range', types: 'Types', cover: 'Coverage of world-standard sizes', sameDia: 'Same diameter', allSize: 'All sizes of this type', added: 'Added to your inquiry', loading: 'Loading…', refNote: 'Dimensions are standard-based reference values, confirmed against your drawing before order.', noPrice: 'Prices are quoted per quantity and spec.', apply: 'for', fl: 'fl', grp: { P: 'steel', M: 'stainless', K: 'cast iron', N: 'non-ferrous', S: 'superalloy', H: 'hardened steel' } },
  ja: { fam: { D: 'ドリル', E: 'エンドミル', R: 'リーマ', T: 'タップ' }, parts: '品番', close: '閉じる', all: '総合カタログ PDF', series: 'シリーズ', mat: '被削材 · ISO 513', pick: '品番選択', dia: '径', type: 'タイプ', mm: 'mm', inch: 'インチ', direct: '径を直接入力 (mm)', chosen: '選択品番', add: '＋ 見積に追加', seriesPdf: 'このシリーズの寸法表 PDF', l1: '有効長', l: '全長', shank: 'シャンク', flutes: '刃数', cool: '給油', oil: '内部給油', dry: '一般', remark: '備考', range: '径範囲', types: 'タイプ数', cover: '世界標準サイズ範囲のカバー率', sameDia: '同じ径', allSize: 'このタイプの全サイズ', added: '問い合わせに追加しました', loading: '読み込み中…', refNote: '寸法は規格基準の参考値です。ご注文前に図面と照合して確定します。', noPrice: '価格は数量・仕様に合わせてお見積りします。', apply: '対応', fl: '枚刃', grp: { P: '一般鋼', M: 'ステンレス', K: '鋳鉄', N: '非鉄', S: '耐熱合金', H: '高硬度鋼' } },
  zh: { fam: { D: '钻头', E: '立铣刀', R: '铰刀', T: '丝锥' }, parts: '个型号', close: '关闭', all: '完整目录 PDF', series: '系列', mat: '加工材料 · ISO 513', pick: '选择型号', dia: '直径', type: '类型', mm: 'mm', inch: '英制', direct: '直接输入直径 (mm)', chosen: '已选型号', add: '＋ 加入询价', seriesPdf: '本系列尺寸表 PDF', l1: '有效长', l: '总长', shank: '柄径', flutes: '刃数', cool: '冷却', oil: '内冷', dry: '外冷', remark: '备注', range: '直径范围', types: '类型数', cover: '世界标准尺寸覆盖率', sameDia: '同一直径', allSize: '本类型全部尺寸', added: '已加入询价单', loading: '加载中…', refNote: '尺寸为标准参考值，下单前由工程师对照图纸确认。', noPrice: '价格按数量与规格报价。', apply: '适用', fl: '刃', grp: { P: '钢', M: '不锈钢', K: '铸铁', N: '有色金属', S: '耐热合金', H: '淬硬钢' } },
} as const;

const SHAPE: Record<string, Record<L4, string>> = {
  point: { ko: '드릴', en: 'drill', ja: 'ドリル', zh: '钻头' },
  square: { ko: '스퀘어', en: 'square', ja: 'スクエア', zh: '平头' },
  ball: { ko: '볼', en: 'ball', ja: 'ボール', zh: '球头' },
  corner: { ko: '코너R', en: 'corner radius', ja: 'ラジアス', zh: '圆鼻' },
  straight: { ko: '스트레이트', en: 'straight', ja: 'ストレート', zh: '直槽' },
  helical: { ko: '헬리컬', en: 'helical', ja: 'ヘリカル', zh: '螺旋' },
  burr: { ko: '로터리 버', en: 'burr', ja: '超硬バー', zh: '旋转锉' },
  saw: { ko: '슬리팅쏘', en: 'slitting saw', ja: 'メタルソー', zh: '锯片铣刀' },
  doubleangle: { ko: '더블앵글', en: 'double angle', ja: 'ダブルアングル', zh: '双角' },
  broach: { ko: '브로치', en: 'broach', ja: 'ブローチ', zh: '拉刀' },
  portmill: { ko: '포트 밀', en: 'port mill', ja: 'ポートミル', zh: '油口铣刀' },
  keyseat: { ko: '키시트', en: 'keyseat', ja: 'キーシート', zh: '键槽' },
  lollipop: { ko: '롤리팝', en: 'lollipop', ja: 'ロリポップ', zh: '棒棒糖' },
  dovetail: { ko: '더브테일', en: 'dovetail', ja: 'アリ溝', zh: '燕尾' },
  router: { ko: '라우터', en: 'router', ja: 'ルーター', zh: '铣刀' },
  countersink: { ko: '카운터싱크', en: 'countersink', ja: '皿もみ', zh: '锪钻' },
  thread: { ko: '나사 밀', en: 'thread mill', ja: 'スレッドミル', zh: '螺纹铣刀' },
};
const MAT: Record<string, [string, string]> = { P: ['#2f6fd6', '#fff'], M: ['#f2c200', '#1a1200'], K: ['#d93a2f', '#fff'], N: ['#2e9d5b', '#fff'], S: ['#e07a12', '#fff'], H: ['#7a7a80', '#fff'] };
type Kind = 'drill' | 'mill' | 'reamer' | 'tap' | 'bar';
const L1N: Record<Kind, Record<L4, string>> = {
  drill: { ko: '홈 길이', en: 'Flute length', ja: '溝長', zh: '槽长' }, mill: { ko: '날 길이', en: 'Length of cut', ja: '刃長', zh: '刃长' },
  reamer: { ko: '날 길이', en: 'Length of cut', ja: '刃長', zh: '刃长' }, tap: { ko: '나사부 길이', en: 'Thread length', ja: 'ねじ部長', zh: '螺纹长' },
  bar: { ko: '가공 깊이', en: 'Reach', ja: '加工深さ', zh: '加工深度' },
};
const DN: Record<'d' | 'tap' | 'bar', Record<L4, string>> = {
  d: { ko: '지름', en: 'Diameter', ja: '径', zh: '直径' }, tap: { ko: '호칭경', en: 'Nominal size', ja: '呼び径', zh: '公称直径' }, bar: { ko: '최소 내경', en: 'Min. bore', ja: '最小内径', zh: '最小内径' },
};
/** 치수 기준 그림 (공구군별 선화) */
function DimFig({ kind, L, l1, dn, oil }: { kind: Kind; L: L4; l1: string; dn: string; oil: boolean }) {
  const tL = { ko: '전장 L', en: 'Overall L', ja: '全長 L', zh: '总长 L' }[L], tS = { ko: '생크 d', en: 'Shank d', ja: 'シャンク d', zh: '柄径 d' }[L];
  const S = kind === 'bar' ? 120 : 150, E = 320, cy = 50, r = 13;
  const body = kind === 'bar' ? <><rect x={S} y={cy - 5} width={E - 14 - S} height={10} fill="#fff" stroke="#0e0e10" /><path d={`M${E - 14} ${cy - 5} L${E} ${cy - 11} L${E} ${cy + 1} L${E - 14} ${cy + 5}Z`} fill="#fff" stroke="#0e0e10" /></>
    : kind === 'drill' ? <><path d={`M${S} ${cy - r} L${E - 16} ${cy - r + 1} L${E} ${cy} L${E - 16} ${cy + r - 1} L${S} ${cy + r}Z`} fill="#fff" stroke="#0e0e10" strokeWidth="1.4" />{[0, 1, 2, 3, 4].map(i => <path key={i} d={`M${S + 14 + i * 30} ${cy - r + 1} Q${S + 28 + i * 30} ${cy} ${S + 42 + i * 30} ${cy + r - 1}`} fill="none" stroke="#0e0e10" />)}</>
    : kind === 'mill' ? <><path d={`M${S} ${cy - r} L${E - 2} ${cy - r} L${E} ${cy} L${E - 2} ${cy + r} L${S} ${cy + r}Z`} fill="#fff" stroke="#0e0e10" strokeWidth="1.4" />{[0, 1, 2, 3, 4].map(i => <path key={i} d={`M${S + 14 + i * 32} ${cy - r} L${S + 36 + i * 32} ${cy + r}`} stroke="#0e0e10" />)}</>
    : kind === 'reamer' ? <><rect x={S} y={cy - r + 1} width={E - S} height={2 * r - 2} fill="#fff" stroke="#0e0e10" strokeWidth="1.4" />{[-6, 0, 6].map(k => <path key={k} d={`M${S + 8} ${cy + k} L${E - 8} ${cy + k}`} stroke="#0e0e10" strokeWidth=".7" />)}</>
    : <><path d={`M${S} ${cy - r + 2} L${E - 14} ${cy - r + 2} L${E} ${cy - 6} L${E} ${cy + 6} L${E - 14} ${cy + r - 2} L${S} ${cy + r - 2}Z`} fill="#fff" stroke="#0e0e10" strokeWidth="1.4" />{Array.from({ length: 16 }, (_, i) => <path key={i} d={`M${S + 18 + i * 9} ${cy - r + 3} L${S + 22 + i * 9} ${cy + r - 3}`} stroke="#0e0e10" strokeWidth=".7" />)}</>;
  return (
    <svg viewBox="-70 0 470 100" width="100%" role="img" aria-label={`${tL} · ${l1} · ${tS} · ${dn}`} style={{ display: 'block' }}>
      <defs><marker id="pva" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#0e0e10" /></marker>
        <marker id="pvg" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#c98a0b" /></marker></defs>
      <rect x={0} y={cy - r} width={S} height={2 * r} fill="#f4f4f5" stroke="#0e0e10" strokeWidth="1.4" />
      {body}
      {oil && <circle cx={E - 26} cy={cy} r="3" fill="#c98a0b" />}
      <path d={`M0 14 L${E} 14`} stroke="#0e0e10" markerStart="url(#pva)" markerEnd="url(#pva)" /><rect x={E / 2 - 34} y={5} width={68} height={16} fill="#fff" /><text x={E / 2} y={18} textAnchor="middle" fontSize="12" fontWeight="700">{tL}</text>
      <path d={`M${S} 86 L${E} 86`} stroke="#c98a0b" strokeWidth="1.4" markerStart="url(#pvg)" markerEnd="url(#pvg)" /><rect x={(S + E) / 2 - 44} y={77} width={88} height={16} fill="#fff" /><text x={(S + E) / 2} y={90} textAnchor="middle" fontSize="12" fontWeight="700" fill="#8a5a00">{l1} L1</text>
      <path d={`M-12 ${cy - r + 2} L-12 ${cy + r - 2}`} stroke="#0e0e10" markerStart="url(#pva)" markerEnd="url(#pva)" /><text x={-20} y={cy + 4} textAnchor="end" fontSize="12" fontWeight="700">{tS}</text>
      <path d={`M${E + 12} ${cy - (kind === 'bar' ? 6 : r - 2)} L${E + 12} ${cy + (kind === 'bar' ? 6 : r - 2)}`} stroke="#0e0e10" markerStart="url(#pva)" markerEnd="url(#pva)" /><text x={E + 20} y={cy + 4} fontSize="12" fontWeight="700">{dn} D</text>
    </svg>
  );
}
const CODE_RE = /TS[DERT]-[A-Z]{1,2}\b/g;
const fmt = (d: number) => (Math.abs(d * 10 - Math.round(d * 10)) > 1e-6 ? d.toFixed(2) : d.toFixed(1));
const enName = (m?: Meta) => (m?.en ?? '').split(/,| Ø| ⌀| —| \(/)[0] || m?.name || '';
const variantOf = (std: string, no: string) => no.slice(std.length + 1).replace(/-[^-]+$/, '');

export default function ProductViewer({ lang }: { lang: Lang }) {
  const L: L4 = (['ko', 'en', 'ja', 'zh'] as const).includes(lang as L4) ? (lang as L4) : 'en';
  const t = T[L];
  const [list, setList] = useState<Meta[] | null>(null);
  const [total, setTotal] = useState(0);
  const [std, setStd] = useState<string | null>(null);
  const [rows, setRows] = useState<R[] | null>(null);
  const [inch, setInch] = useState(false);
  const [v, setV] = useState('');
  const [idx, setIdx] = useState(0);
  const [tab, setTab] = useState<'dia' | 'type'>('dia');
  const [toast, setToast] = useState('');
  const [cov, setCov] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const cache = useRef(new Map<string, R[]>());

  const loadList = useCallback(async () => {
    if (list) return list;
    const j = await fetch('/api/series').then(r => r.json());
    setList(j.series); setTotal(j.total);
    return j.series as Meta[];
  }, [list]);

  const open = useCallback(async (code: string) => {
    setStd(code); setRows(cache.current.get(code) ?? null); setCov(false); setTab('dia');
    try { history.replaceState(null, '', `#p-${code}`); } catch { /* 무시 */ }
    loadList().catch(() => {});
    let rs = cache.current.get(code);
    if (!rs) {
      const j = await fetch(`/api/series/${code}`).then(r => r.json());
      rs = (j.rows as Row[]).map(a => ({ no: a[0], d: a[1], w: a[2], l: a[3], sh: a[4], f: a[5], xd: a[6], c: !!a[7], shape: a[8], note: a[9], v: variantOf(code, a[0]), inch: /I$/.test(variantOf(code, a[0])) }));
      cache.current.set(code, rs);
    }
    setRows(rs);
    const mm = rs.filter(r => !r.inch);
    const pool = mm.length ? mm : rs;
    const vs = [...new Set(pool.map(r => r.v))];
    const first = vs.includes('5DC') ? '5DC' : vs[0];
    setInch(!mm.length);
    pickVariant(pool, first, 8);
    requestAnimationFrame(() => requestAnimationFrame(() => setCov(true)));
  }, [loadList]); // eslint-disable-line react-hooks/exhaustive-deps

  const close = useCallback(() => {
    setStd(null);
    try { if (location.hash.startsWith('#p-')) history.replaceState(null, '', location.pathname + location.search); } catch { /* 무시 */ }
  }, []);

  // 홈 카드·«전체 규격표» 링크 클릭 가로채기 + 주소의 #p-시리즈로 바로 열기
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest?.('#find a');
      if (!a) return;
      const codes = (a.textContent ?? '').match(CODE_RE);
      e.preventDefault();
      open(codes?.[0] ?? 'TSD-G');
    };
    document.addEventListener('click', onClick);
    const fromHash = () => { const h = decodeURIComponent(location.hash); if (/^#p-TS[DERT]-[A-Z]{1,2}$/.test(h)) open(h.slice(3)); };
    fromHash();
    window.addEventListener('hashchange', fromHash);
    return () => { document.removeEventListener('click', onClick); window.removeEventListener('hashchange', fromHash); };
  }, [open]);

  useEffect(() => {
    if (!std) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    closeRef.current?.focus();
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [std, close]);

  const pool = useMemo(() => (rows ?? []).filter(r => r.inch === inch), [rows, inch]);
  const variants = useMemo(() => [...new Set(pool.map(r => r.v))], [pool]);
  const dias = useMemo(() => [...new Set(pool.filter(r => r.v === v).map(r => r.d))].sort((a, b) => a - b), [pool, v]);
  const cur = pool.find(r => r.v === v && r.d === dias[idx]) ?? pool[0];

  function pickVariant(p: R[], nv: string, want: number) {
    const ds = [...new Set(p.filter(r => r.v === nv).map(r => r.d))].sort((a, b) => a - b);
    let bi = 0;
    ds.forEach((x, i) => { if (Math.abs(x - want) < Math.abs(ds[bi] - want)) bi = i; });
    setV(nv); setIdx(bi);
  }
  const setUnit = (toInch: boolean) => {
    if (!rows) return;
    const p = rows.filter(r => r.inch === toInch);
    if (!p.length) return;
    setInch(toInch);
    const nv = p.some(r => r.v === v + 'I') ? v + 'I' : p.some(r => r.v === v.replace(/I$/, '')) ? v.replace(/I$/, '') : p[0].v;
    pickVariant(p, nv, cur?.d ?? 8);
  };
  const pickRow = (r: R) => { pickVariant(pool, r.v, r.d); };
  const add = (r: R) => {
    addToSheet({ key: r.no, label: r.no, std: std ?? undefined, idmm: r.d, wmm: r.w, mat: null, qty: null, status: 'quote' });
    setToast(`${r.no} — ${t.added}`);
    window.clearTimeout((add as unknown as { tm?: number }).tm);
    (add as unknown as { tm?: number }).tm = window.setTimeout(() => setToast(''), 1800);
  };

  if (!std) return null;
  const meta = list?.find(m => m.std === std);
  const fam = std[2] as 'D' | 'E' | 'R' | 'T';
  const kind: Kind = rows?.some(r => r.shape === 'borer') ? 'bar' : fam === 'T' ? 'tap' : fam === 'R' ? 'reamer' : fam === 'E' ? 'mill' : 'drill';
  const ov = DIM_OVERRIDE[std];
  const l1n = ov?.l1[L] ?? L1N[kind][L];
  const shn = ov?.sh?.[L] ?? t.shank;
  const dn = ov?.d[L] ?? DN[kind === 'tap' ? 'tap' : kind === 'bar' ? 'bar' : 'd'][L];
  const groups = (meta?.groups ?? '').split('·').map(x => x.trim()).filter(Boolean);
  const allD = rows ? rows.map(r => r.d) : [];
  const vRows = pool.filter(r => r.v === v);
  const desc = (r: R) => [SHAPE[r.shape]?.[L], r.f ? `${r.f}${t.fl}` : '', r.xd ? `${r.xd}×D` : '', r.c ? t.oil : ''].filter(Boolean).join(' · ');
  const tableRows = tab === 'dia' ? pool.filter(r => r.d === cur?.d) : vRows;
  const covPct = Math.min(96, 70 + Math.round(Math.log10((meta?.count ?? 100) + 1) * 6));

  return (
    <div className={s.ov} role="dialog" aria-modal="true" aria-label={`${std} ${meta?.name ?? ''}`}>
      <div className={s.bar}>
        <span className={s.crumb}>{t.fam[fam]}</span>
        <select className={s.pick} value={std} onChange={e => open(e.target.value)} aria-label={t.series}>
          {(list ?? [{ std, family: fam, name: '', use: '', groups: '', en: '', count: 0 }]).map(m => (
            <option key={m.std} value={m.std}>{m.std}{m.name ? ` — ${L === 'ko' ? m.name : enName(m)}` : ''}</option>
          ))}
        </select>
        {meta && <span className={s.muted}>{meta.count.toLocaleString()} {t.parts}{total ? ` / ${total.toLocaleString()}` : ''}</span>}
        <span className={s.right}>
          <a className={s.ghost} href="/catalog/Tooling-Solution-Catalog.pdf" target="_blank" rel="noopener">{t.all}</a>
          <a className={s.ghost} href={`${L === 'en' ? '' : `/${L}`}/guide#glossary`} target="_blank" rel="noopener">{{ ko: '용어 풀이', en: 'Glossary', ja: '用語解説', zh: '术语解释' }[L]}</a>
          <button ref={closeRef} className={s.close} onClick={close}>✕ {t.close}</button>
        </span>
      </div>

      {!rows || !cur ? <div className={s.load}>{t.loading}</div> : (
        <div className={s.lay}>
          <div className={s.col}>
            <div className={s.pn}>
              <h3>SERIES</h3>
              <div className={s.nm}><span className={s.mk}>{std}</span></div>
              <div className={s.sub}>{L === 'ko' ? meta?.name : enName(meta)}</div>
              <p className={s.use}>{L === 'ko' ? meta?.use : meta?.en}</p>
              <div className={s.kv}>
                <span>{t.range}</span><b className={s.mono}>Ø{fmt(Math.min(...allD))} – {fmt(Math.max(...allD))}</b>
                <span>{t.types}</span><b>{new Set(rows.map(r => r.v)).size}</b>
                <span>{t.parts}</span><b>{rows.length.toLocaleString()}</b>
              </div>
              <div className={s.cov}><i style={{ width: cov ? `${covPct}%` : 0 }} /></div>
              <div className={s.note}>{t.cover}</div>
            </div>
            <div className={s.pn}>
              <h3>{t.mat}</h3>
              <div className={s.mat}>
                {Object.keys(MAT).map(m => groups.includes(m)
                  ? <span key={m} style={{ background: MAT[m][0], color: MAT[m][1], borderColor: 'transparent' }}>{m}</span>
                  : <span key={m}>{m}</span>)}
              </div>
              <div className={s.note}>{groups.map(g => `${g} ${t.grp[g as keyof typeof t.grp] ?? ''}`).join(' · ')}</div>
            </div>
            <div className={s.pn}>
              <h3>{({ ko: '치수 기준', en: 'Dimensions', ja: '寸法基準', zh: '尺寸说明' } as const)[L]}</h3>
              <DimFig kind={kind} L={L} l1={l1n} dn={dn} oil={rows.some(r => r.c)} />
            </div>
          </div>

          <div className={s.stage}>
            <div className={`${s.ring} ${s.r3}`} /><div className={`${s.ring} ${s.r1}`} /><div className={`${s.ring} ${s.r2}`} />
            <img key={std} className={s.tool} src={SERIES_IMAGE(std)} alt={`${std} ${meta?.name ?? ''}`} />
            <div key={cur.no}>
              {[[`Ø ${fmt(cur.d)} mm`, '52%', '14%', 60], [`${l1n} ${cur.w}`, '40%', '74%', 60], [`${t.l} ${cur.l}`, '12%', '86%', 60], [`${shn} Ø${cur.sh}`, '6%', '62%', 40]].map(([txt, l, tp, w], i) => (
                <div key={i} className={s.dim} style={{ left: l as string, top: tp as string }}>
                  <div className={s.ln} style={{ width: w as number, animationDelay: `${0.4 + i * 0.25}s` }} />
                  <div className={s.tg} style={{ animationDelay: `${0.6 + i * 0.25}s` }}>{txt}</div>
                </div>
              ))}
            </div>
          </div>

          <div className={s.pn} style={{ alignSelf: 'start' }}>
            <h3>{t.pick}</h3>
            {rows.some(r => r.inch) && rows.some(r => !r.inch) && (
              <div className={s.units}>
                <button aria-pressed={!inch} onClick={() => setUnit(false)}>{t.mm}</button>
                <button aria-pressed={inch} onClick={() => setUnit(true)}>{t.inch}</button>
              </div>
            )}
            <div className={s.lbl}>{dn}</div>
            <div className={s.dia}>Ø {fmt(cur.d)}{inch && cur.note && <small>({cur.note.split(' · ')[0]})</small>}</div>
            {dias.length > 1 && <>
              <input className={s.range} type="range" min={0} max={dias.length - 1} value={idx} onChange={e => setIdx(+e.target.value)} aria-label={t.dia} />
              <div className={s.ends}><span>{fmt(dias[0])}</span><span>{fmt(dias[dias.length - 1])}</span></div>
            </>}
            {!inch && dias.length > 8 && (
              <input className={s.num} type="number" inputMode="decimal" step="0.01" placeholder={t.direct} aria-label={t.direct}
                onChange={e => { const x = parseFloat(e.target.value); if (!isFinite(x)) return; let bi = 0; dias.forEach((d, i) => { if (Math.abs(d - x) < Math.abs(dias[bi] - x)) bi = i; }); setIdx(bi); }} />
            )}
            <div className={s.lbl}>{t.type}</div>
            <div className={s.chips}>
              {variants.map(x => <button key={x} aria-pressed={x === v} onClick={() => pickVariant(pool, x, cur.d)}>{x}</button>)}
            </div>
            <div className={s.vdesc}>{desc(cur)}</div>
            <div className={s.sel}>
              <div className={s.muted} style={{ fontSize: 13 }}>{t.chosen}</div>
              <div className={s.pno}>{cur.no}</div>
              <div className={s.kv}>
                <span>{l1n}</span><b className={s.mono}>{cur.w} mm</b>
                <span>{t.l}</span><b className={s.mono}>{cur.l} mm</b>
                <span>{shn}</span><b className={s.mono}>Ø{cur.sh}{ov?.sh ? ' H7' : ' h6'}</b>
                {cur.f > 0 && <><span>{t.flutes}</span><b>{cur.f}</b></>}
                <span>{t.cool}</span><b>{cur.c ? t.oil : t.dry}</b>
                {cur.note && <><span>{t.remark}</span><b>{cur.note}</b></>}
              </div>
            </div>
            <button className={s.go} onClick={() => add(cur)}>{t.add}</button>
            <a className={s.go2} href={`/catalog/pdf/${std}.pdf`} target="_blank" rel="noopener">{t.seriesPdf}</a>
            <div className={s.note}>{t.refNote} {t.noPrice}</div>
          </div>

          <div className={`${s.pn} ${s.tbl}`}>
            <div className={s.tblHead}>
              <div className={s.tabs}>
                <button aria-pressed={tab === 'dia'} onClick={() => setTab('dia')}>{t.sameDia} Ø{fmt(cur.d)}</button>
                <button aria-pressed={tab === 'type'} onClick={() => setTab('type')}>{t.allSize} · {v}</button>
              </div>
              <span className={s.muted} style={{ fontSize: 13 }}>{tableRows.length} {t.parts}</span>
            </div>
            <div className={s.scroll}>
              <table className={s.t}>
                <thead><tr><th>{t.parts}</th><th>{dn} D</th><th>{t.type}</th><th>{l1n} L1</th><th>{t.l} L</th><th>{shn} d</th><th>{t.oil}</th><th /></tr></thead>
                <tbody>
                  {tableRows.map(r => (
                    <tr key={r.no} className={r.no === cur.no ? s.on : undefined} onClick={() => pickRow(r)}>
                      <td>{r.no}</td><td className={s.n}>{fmt(r.d)}</td><td>{desc(r) || r.v}</td><td className={s.n}>{r.w}</td><td className={s.n}>{r.l}</td><td className={s.n}>Ø{r.sh}</td><td>{r.c ? '●' : '—'}</td>
                      <td><button onClick={e => { e.stopPropagation(); add(r); }}>＋</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={s.toast} role="status">{toast}</div>}
    </div>
  );
}
