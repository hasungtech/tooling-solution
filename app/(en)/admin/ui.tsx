// 백오피스 공통 모양 — 관리자 화면 전용 (검색엔진 차단, 고객은 볼 수 없음)
import Link from 'next/link';

export const page: React.CSSProperties = { maxWidth: 1100, margin: '0 auto', padding: '24px 16px 64px', fontFamily: 'system-ui, -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif', color: '#1a1f2b', background: '#fff', minHeight: '100vh', colorScheme: 'light' };
export const card: React.CSSProperties = { border: '1px solid #e3e6ec', borderRadius: 10, padding: '14px 16px', background: '#fafbfc' };
export const small: React.CSSProperties = { fontSize: 13, color: '#5b6372' };
export const th: React.CSSProperties = { textAlign: 'left', padding: '8px 10px', borderBottom: '1px solid #e3e6ec', fontWeight: 600, fontSize: 13, color: '#5b6372', whiteSpace: 'nowrap' };
export const td: React.CSSProperties = { textAlign: 'left', padding: '8px 10px', borderBottom: '1px solid #f0f2f5', fontSize: 14, verticalAlign: 'top' };
export const input: React.CSSProperties = { font: 'inherit', fontSize: 14, padding: '7px 9px', borderRadius: 6, border: '1px solid #cfd4dc', width: '100%', boxSizing: 'border-box', background: '#fff', color: '#1a1f2b' };
export const btn: React.CSSProperties = { font: 'inherit', fontSize: 14, padding: '9px 16px', borderRadius: 6, border: '1px solid #1a1f2b', background: '#fff', color: '#1a1f2b', cursor: 'pointer' };
export const btnPrimary: React.CSSProperties = { ...btn, background: '#c64a1f', borderColor: '#c64a1f', color: '#fff', fontWeight: 600 };

export function AdminNav({ at }: { at: 'inquiries' | 'usage' | 'funnel' }) {
  const a = (on: boolean): React.CSSProperties => ({ padding: '6px 12px', borderRadius: 6, textDecoration: 'none', color: on ? '#fff' : '#1a1f2b', background: on ? '#1a1f2b' : 'transparent', fontSize: 14 });
  return (
    <nav style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 18, flexWrap: 'wrap' }}>
      <b style={{ marginRight: 10 }}>Tooling Solution 백오피스</b>
      <Link href="/admin/inquiries" style={a(at === 'inquiries')}>문의 관리</Link>
      <Link href="/admin/funnel" style={a(at === 'funnel')}>방문 → 문의</Link>
      <Link href="/admin/usage" style={a(at === 'usage')}>AI 사용량</Link>
    </nav>
  );
}

export const kst = (iso: string) => new Date(new Date(iso).getTime() + 9 * 3600_000).toISOString().slice(0, 16).replace('T', ' ');
