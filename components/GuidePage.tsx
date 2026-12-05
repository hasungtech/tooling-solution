// 주문 안내 · 용어 풀이 — 처음 온 구매자가 이 한 장으로 주문할 수 있게 (2026-12-06 대표 지시: 뜻 모를 표현이 없도록)
import s from '@/app/legal.module.css';
import { Foot, Top } from '@/components/PageChrome';
import { GUIDE, type GuideLang } from '@/lib/guide';
import { pathFor } from '@/app/site';
import type { Lang } from '@/lib/i18n';

export const guideHref = (l: Lang) => (l === 'en' ? '/guide' : `/${l}/guide`);
export const GUIDE_LABEL: Record<GuideLang, string> = { ko: '주문 안내 · 용어 풀이', en: 'How to order · Glossary', ja: 'ご注文方法 · 用語解説', zh: '订购指南 · 术语解释' };

export default function GuidePage({ lang }: { lang: GuideLang }) {
  const g = GUIDE[lang];
  return (
    <>
      <Top lang={lang} altHref={guideHref} />
      <main className={s.wrap} lang={lang === 'zh' ? 'zh-Hans' : lang}>
        <h1 className={s.title}>{g.title}</h1>
        <p className={s.p}>{g.lead}</p>

        <h2 className={s.h2}>{g.hSteps}</h2>
        <div className={s.tableWrap}><table className={s.table}><tbody>
          {g.steps.map(([a, b]) => <tr key={a}><th scope="row" style={{ whiteSpace: 'nowrap' }}>{a}</th><td>{b}</td></tr>)}
        </tbody></table></div>
        <p className={s.p}><a href={`${pathFor(lang)}#ask`} style={{ fontWeight: 700 }}>→ {g.steps[0][0].replace(/^1\.\s*/, '')}</a></p>

        <h2 className={s.h2}>{g.hTerms}</h2>
        <div className={s.tableWrap}><table className={s.table}><tbody>
          {g.terms.map(([a, b]) => <tr key={a}><th scope="row" style={{ whiteSpace: 'nowrap' }}>{a}</th><td>{b}</td></tr>)}
        </tbody></table></div>

        <h2 className={s.h2}>{g.hTell}</h2>
        <ul className={s.ul}>{g.tell.map(x => <li key={x} className={s.li}>{x}</li>)}</ul>

        <h2 className={s.h2}>{g.hPart}</h2>
        <p className={s.p} style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 18 }}>{g.partEx}</p>
        <div className={s.tableWrap}><table className={s.table}><tbody>
          {g.part.map(([a, b]) => <tr key={a}><th scope="row" style={{ fontFamily: 'var(--font-mono)' }}>{a}</th><td>{b}</td></tr>)}
        </tbody></table></div>

        <h2 className={s.h2} id="glossary">{g.hGloss}</h2>
        <div className={s.tableWrap}><table className={s.table}><tbody>
          {g.gloss.map(([a, b]) => <tr key={a}><th scope="row">{a}</th><td>{b}</td></tr>)}
        </tbody></table></div>
        <p className={s.p}>{g.ask}</p>
      </main>
      <Foot lang={lang} altHref={guideHref} />
    </>
  );
}
