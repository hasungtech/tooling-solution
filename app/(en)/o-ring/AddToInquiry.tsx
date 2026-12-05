'use client';

// 규격 페이지 «문의에 추가» — 견적을 바로 보내지 않고 문의서에 한 줄 담는다 (2026-11-28 대표 결정).
// 재질·수량은 골라도 되고 비워도 된다 — 비면 담당자가 메일로 묻는다. 숫자는 카탈로그 그대로(서버가 넘겨준 값).

import { useState } from 'react';
import type { LineData } from '@/lib/inquiry';
import { addToSheet, useSheet } from '@/lib/inquiryStore';
import { INQ_T } from '@/lib/inquiryI18n';
import type { Lang } from '@/lib/i18n';
import { MATERIALS, type Material } from '@/lib/specs';
import s from './spec.module.css';

export function AddToInquiry({ lang, line, homeHref }: { lang: Lang; line: Omit<LineData, 'mat' | 'qty' | 'status'>; homeHref: string }) {
  const t = INQ_T[lang];
  const sheet = useSheet();
  const [mat, setMat] = useState<Material | null>(null);
  const [qty, setQty] = useState('');
  const [added, setAdded] = useState(false);

  return (
    <div className={s.add}>
      <div className={s.addLab}>{t.matOpt}</div>
      <div className={s.addMats}>
        {MATERIALS.map(m => (
          <button key={m} type="button" aria-pressed={mat === m} className={mat === m ? s.addOn : undefined} onClick={() => setMat(mat === m ? null : m)}>
            {m}
          </button>
        ))}
      </div>
      <div className={s.addRow}>
        <label className={s.addQty}>
          <span>{t.qtyOpt}</span>
          <input inputMode="numeric" value={qty} onChange={e => setQty(e.target.value.replace(/\D/g, '').slice(0, 8))} placeholder="—" />
        </label>
        <button
          type="button"
          className={`${s.btn} ${s.primary}`}
          onClick={() => {
            addToSheet({ ...line, mat, qty: qty ? Math.max(1, Number(qty)) : null, status: 'quote' });
            setAdded(true);
          }}
        >
          {t.addPage}
        </button>
      </div>
      {added && (
        <p className={s.addDone} role="status">
          ✓ {t.addedPage(sheet.length)} — <a href={`${homeHref}#ask`}>{t.review}</a>
        </p>
      )}
    </div>
  );
}
