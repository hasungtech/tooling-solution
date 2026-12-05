// Tooling Solution 로고 (H1안) — Rock Salt 손글씨 + «Solution» 뒤 금색 마커 하이라이트 + 금색 마침표.
// 디자인 캔버스(Main.dc.html)의 로고를 그대로 옮겼다. 크기는 fontSize로만 바꾼다.

const HL = 'M4.5 4.4 L20 5.2 L40 6.8 L60 3.1 L80 4.6 L100 9.0 L120 8.0 L140 6.8 L160 6.8 L180 6.1 L200 7.0 L202.7 30 L200 51.4 L180 55.4 L160 56.2 L140 51.9 L120 53.9 L100 53.8 L80 52.4 L60 56.0 L40 51.4 L20 54.6 L-1.6 54.3 Z';

export default function BrandLogo({ size = 22, rotate = -2 }: { size?: number | string; rotate?: number }) {
  return (
    <span
      style={{
        fontFamily: 'var(--font-logo), cursive', fontWeight: 400, fontSize: size, lineHeight: 1.5,
        whiteSpace: 'nowrap', display: 'inline-block', transform: `rotate(${rotate}deg)`, direction: 'ltr', unicodeBidi: 'isolate', color: 'var(--color-text)',
      }}
    >
      Tooling&nbsp;
      <span style={{ position: 'relative', display: 'inline-block', whiteSpace: 'nowrap' }}>
        <svg viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true" style={{ position: 'absolute', left: '-6%', top: '38%', width: '112%', height: '46%', transform: 'rotate(-1.5deg)', overflow: 'visible' }}>
          <path d={HL} fill="#C98A0B" fillOpacity="0.55" />
        </svg>
        <span style={{ position: 'relative' }}>Solution</span>
      </span>
      <span style={{ color: '#C98A0B' }}>.</span>
    </span>
  );
}
