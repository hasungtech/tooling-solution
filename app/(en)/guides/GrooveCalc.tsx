'use client';

// 오링 홈 계산기 — 두께(+선택: 내경)와 용도를 넣으면 권장 홈 치수를 보여 준다 (브라우저에서 계산, 서버 호출 없음).
// 계산은 lib/calc.ts grooveDesign 그대로 — 홈 설계 가이드 표·AI 엔지니어와 같은 규칙. 숫자를 손으로 쓰지 않는다.
import { useMemo, useState } from 'react';
import { grooveDesign, type GrooveApp } from '@/lib/calc';
import s from '../o-ring/spec.module.css';

export interface GcalcLabels {
  csLabel: string; idLabel: string; unit: string; mm: string; inch: string; appLabel: string;
  apps: Record<GrooveApp, string>; resultsH: string; colSqueeze: string; colDepth: string; colWidth: string;
  fill: string; grooveDia: string; grooveDiaNote: string; invalid: string;
}

const APPS: GrooveApp[] = ['static_radial', 'face', 'dynamic'];

export default function GrooveCalc({ t }: { t: GcalcLabels }) {
  const [unit, setUnit] = useState<'mm' | 'in'>('mm');
  const [csIn, setCs] = useState('3.53');
  const [idIn, setId] = useState('');
  const [app, setApp] = useState<GrooveApp>('static_radial');

  const res = useMemo(() => {
    const k = unit === 'in' ? 25.4 : 1;
    const w = parseFloat(csIn.replace(',', '.')) * k;
    const idRaw = parseFloat(idIn.replace(',', '.')) * k;
    if (!(w > 0) || w > 50) return null;
    return grooveDesign(w, app, idRaw > 0 ? idRaw : undefined);
  }, [unit, csIn, idIn, app]);

  const input: React.CSSProperties = { font: 'inherit', fontSize: 20, padding: '10px 12px', borderRadius: 0, border: '1px solid var(--color-divider)', width: '100%', background: 'color-mix(in srgb, var(--color-bg) 45%, #fff)' };
  const mm = (x: number, d = 2) => `${x.toFixed(d)} mm`;
  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, margin: '20px 0' }}>
        <label><div className={s.k}>{t.csLabel}</div><input style={input} inputMode="decimal" value={csIn} onChange={e => setCs(e.target.value)} dir="ltr" /></label>
        <label><div className={s.k}>{t.appLabel}</div>
          <select style={input} value={app} onChange={e => setApp(e.target.value as GrooveApp)}>
            {APPS.map(a => <option key={a} value={a}>{t.apps[a]}</option>)}
          </select>
        </label>
        <label><div className={s.k}>{t.unit}</div>
          <select style={input} value={unit} onChange={e => setUnit(e.target.value as 'mm' | 'in')}>
            <option value="mm">{t.mm}</option><option value="in">{t.inch}</option>
          </select>
        </label>
        {app !== 'face' && (
          <label><div className={s.k}>{t.idLabel}</div><input style={input} inputMode="decimal" value={idIn} onChange={e => setId(e.target.value)} dir="ltr" placeholder="—" /></label>
        )}
      </div>
      <h2 className={s.h2} style={{ marginTop: 18 }}>{t.resultsH}</h2>
      {res ? (
        <>
          <div className={s.dims} style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
            <div><div className={s.k}>{t.colDepth}</div><div className={s.v} dir="ltr">{mm(res.depth_mm)}</div><div className={s.i} dir="ltr">{res.depth_range_mm[0].toFixed(2)} – {res.depth_range_mm[1].toFixed(2)} mm</div></div>
            <div><div className={s.k}>{t.colWidth}</div><div className={s.v} dir="ltr">{mm(res.width_mm, 1)}</div><div className={s.i} dir="ltr">{t.fill} {res.fill_pct} %</div></div>
            <div><div className={s.k}>{t.colSqueeze}</div><div className={s.v} dir="ltr">{res.squeeze_pct} %</div><div className={s.i} dir="ltr">{res.squeeze_range_pct[0]} – {res.squeeze_range_pct[1]} %</div></div>
            {res.groove_dia_mm != null && (
              <div><div className={s.k}>{t.grooveDia}</div><div className={s.v} dir="ltr">{mm(res.groove_dia_mm)}</div><div className={s.i}>{t.grooveDiaNote.replace('{stretch}', String(res.stretch_pct))}</div></div>
            )}
          </div>
        </>
      ) : (
        <p className={s.verify}>{t.invalid}</p>
      )}
    </div>
  );
}
