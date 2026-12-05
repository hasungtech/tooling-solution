'use client';
// 백오피스 화면 오류 — 배포 직후 예전 화면에서 버튼을 누르면 새 버전 코드를 못 불러와 깨질 수 있다
// (2026-11-29 대표 실사용: «고객에게 보내기» 뒤 Application error — 메일은 발송됨). 한 번은 자동으로 새로 고치고, 그래도 안 되면 안내.
import { useEffect } from 'react';

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    try {
      const k = 'ors-admin-reload';
      const last = Number(sessionStorage.getItem(k) || 0);
      if (Date.now() - last > 30_000) { sessionStorage.setItem(k, String(Date.now())); location.reload(); }
    } catch { /* 저장소를 못 쓰면 버튼으로 */ }
  }, []);
  return (
    <main style={{ maxWidth: 640, margin: '60px auto', padding: 16, fontFamily: 'system-ui, sans-serif', color: '#1a1f2b' }}>
      <h1 style={{ fontSize: 20 }}>화면을 다시 불러와야 합니다</h1>
      <p style={{ lineHeight: 1.6 }}>사이트가 방금 새 버전으로 바뀌었거나 화면을 그리다 문제가 생겼습니다. <b>방금 누른 작업(저장·발송)은 이미 처리됐을 수 있으니</b> 새로 고친 뒤 «보낸 기록»을 먼저 확인하세요.</p>
      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={() => location.reload()} style={{ padding: '10px 16px', borderRadius: 8, border: 0, background: '#c64a1f', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>새로 고침</button>
        <button onClick={() => reset()} style={{ padding: '10px 16px', borderRadius: 8, border: '1px solid #cfd4dc', background: '#fff', cursor: 'pointer' }}>다시 시도</button>
      </div>
      {error.digest && <p style={{ fontSize: 12, color: '#5b6372', marginTop: 16 }}>오류 번호: {error.digest}</p>}
    </main>
  );
}
