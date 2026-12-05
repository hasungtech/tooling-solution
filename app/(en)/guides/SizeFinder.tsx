'use client';

// 규격 찾기 — 측정한 내경×두께를 입력하면 가장 가까운 표준 규격을 보여 준다 (브라우저에서 계산, 서버 호출 없음).
// 일치 기준은 lib/catalog/search.ts와 같다: 내경 ±max(0.15mm, 0.5%) · 두께 ±0.05mm = 거의 동일.
import Link from 'next/link';
import { useMemo, useState } from 'react';
import s from '../o-ring/spec.module.css';

export interface FinderRow { std: string; no: string; name: string; id: number; w: number; href: string }
export interface FinderLabels {
  idLabel: string; csLabel: string; unit: string; mm: string; inch: string;
  resultsH: string; colStd: string; colSize: string; colDims: string; colDiff: string;
  same: string; close: string; none: string; hint: string;
}

const EPS = 1e-6;
/** 차이 표기 — 반올림 후 부호 (−0.00이 아니라 ±0.00) */
const sign = (raw: number) => {
  const v = Math.round(raw * 100) / 100;
  return (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(v).toFixed(2);
};

export default function SizeFinder({ rows, t, stdLabel }: { rows: FinderRow[]; t: FinderLabels; stdLabel: Record<string, string> }) {
  const [unit, setUnit] = useState<'mm' | 'in'>('mm');
  const [idIn, setId] = useState('24.99');
  const [csIn, setCs] = useState('3.53');

  const res = useMemo(() => {
    const k = unit === 'in' ? 25.4 : 1;
    const id = parseFloat(idIn.replace(',', '.')) * k;
    const w = parseFloat(csIn.replace(',', '.')) * k;
    if (!(id > 0) || !(w > 0)) return null;
    const tolId = Math.max(0.6, id * 0.006);
    return rows
      .filter(r => Math.abs(r.id - id) <= tolId && Math.abs(r.w - w) <= 0.5)
      .map(r => {
        const dId = r.id - id;
        const dW = r.w - w;
        const tag = Math.abs(dId) <= Math.max(0.15, id * 0.005) + EPS && Math.abs(dW) <= 0.05 + EPS ? 'same' : Math.abs(dW) <= 0.1 + EPS ? 'close' : 'diff';
        return { ...r, dId, dW, tag, dist: Math.abs(dId) + Math.abs(dW) * 1.4 };
      })
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 10);
  }, [rows, unit, idIn, csIn]);

  const input: React.CSSProperties = { font: 'inherit', fontSize: 20, padding: '10px 12px', borderRadius: 0, border: '1px solid var(--color-divider)', width: '100%', background: 'color-mix(in srgb, var(--color-bg) 45%, #fff)' };
  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, margin: '20px 0' }}>
        <label><div className={s.k}>{t.idLabel}</div><input style={input} inputMode="decimal" value={idIn} onChange={e => setId(e.target.value)} dir="ltr" /></label>
        <label><div className={s.k}>{t.csLabel}</div><input style={input} inputMode="decimal" value={csIn} onChange={e => setCs(e.target.value)} dir="ltr" /></label>
        <label><div className={s.k}>{t.unit}</div>
          <select style={input} value={unit} onChange={e => setUnit(e.target.value as 'mm' | 'in')}>
            <option value="mm">{t.mm}</option><option value="in">{t.inch}</option>
          </select>
        </label>
      </div>
      <p className={s.note}>{t.hint}</p>
      <h2 className={s.h2} style={{ marginTop: 18 }}>{t.resultsH}</h2>
      {res && res.length ? (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th>{t.colStd}</th><th>{t.colSize}</th><th>{t.colDims}</th><th>{t.colDiff}</th><th><span className="sr-only">{t.same} / {t.close}</span></th></tr></thead>
            <tbody>
              {res.map(r => (
                <tr key={r.href}>
                  <td><bdi>{stdLabel[r.std] ?? r.std}</bdi></td>
                  <td dir="ltr"><Link href={r.href}>{r.name}</Link></td>
                  <td dir="ltr">{r.id.toFixed(2)} × {r.w.toFixed(2)}</td>
                  <td dir="ltr">ID {sign(r.dId)} · CS {sign(r.dW)}</td>
                  <td>{r.tag !== 'diff' && <span className={`${s.tag} ${r.tag === 'same' ? s.same : s.close}`}>{r.tag === 'same' ? t.same : t.close}</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className={s.verify}>{t.none}</p>
      )}
    </div>
  );
}
