'use client';

import { useEffect, useRef, useState } from 'react';
import { geoDistance, geoGraticule10, geoOrthographic, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Feature, Geometry } from 'geojson';
import { useLang } from './LangContext';
import { useMotion } from './MotionContext';

const MAP_URL = '/data/countries-110m.json';

const BUSAN: [number, number] = [129.04, 35.1];

interface City {
  c: [number, number];
  l: string;
  main?: boolean;
  dx: number;
  dy: number;
  a: CanvasTextAlign;
}

/**
 * 부산 발 노선 — 사이트가 제공하는 18개 언어권의 산업 허브 전부 (2026-10-28 결정).
 * main = 언어판이 있는 대표 도시(원 표시). 라벨 오프셋은 이웃 도시와 겹치지 않게 손으로 둔 값.
 */
const CITY: City[] = [
  { c: BUSAN, l: 'BUSAN — HQ', main: true, dx: -12, dy: -10, a: 'end' },
  // 동아시아 — ja · zh · zh-tw
  { c: [139.69, 35.68], l: 'TOKYO', main: true, dx: 12, dy: 14, a: 'start' },
  { c: [121.47, 31.23], l: 'SHANGHAI', main: true, dx: -12, dy: 14, a: 'end' },
  { c: [121.56, 25.03], l: 'TAIPEI', main: true, dx: 11, dy: 12, a: 'start' },
  // 동남아 — vi · th · id · (en) 싱가포르·쿠알라룸푸르
  { c: [106.63, 10.82], l: 'HO CHI MINH', main: true, dx: 10, dy: -4, a: 'start' },
  { c: [100.5, 13.76], l: 'BANGKOK', main: true, dx: -9, dy: 4, a: 'end' },
  { c: [103.82, 1.35], l: 'SINGAPORE', dx: 10, dy: 4, a: 'start' },
  { c: [106.85, -6.21], l: 'JAKARTA', main: true, dx: 6, dy: 15, a: 'start' },
  { c: [101.69, 3.14], l: 'KUALA LUMPUR', dx: -10, dy: -8, a: 'end' },
  // 남아시아·중동 — hi · ar
  { c: [72.88, 19.08], l: 'MUMBAI', main: true, dx: -10, dy: 12, a: 'end' },
  { c: [55.27, 25.2], l: 'DUBAI', main: true, dx: -10, dy: -6, a: 'end' },
  // 유럽·러시아·터키 — de · fr · it · es · pl · ru · tr · (en) 런던
  { c: [28.98, 41.01], l: 'ISTANBUL', main: true, dx: 9, dy: 13, a: 'start' },
  { c: [37.62, 55.75], l: 'MOSCOW', main: true, dx: 10, dy: -5, a: 'start' },
  { c: [21.01, 52.23], l: 'WARSAW', main: true, dx: 9, dy: 2, a: 'start' },
  { c: [8.68, 50.11], l: 'FRANKFURT', main: true, dx: -10, dy: -5, a: 'end' },
  { c: [9.19, 45.46], l: 'MILAN', main: true, dx: 9, dy: 12, a: 'start' },
  { c: [2.35, 48.86], l: 'PARIS', main: true, dx: -10, dy: 8, a: 'end' },
  { c: [-3.7, 40.42], l: 'MADRID', main: true, dx: -10, dy: 10, a: 'end' },
  { c: [-0.13, 51.51], l: 'LONDON', dx: -10, dy: -7, a: 'end' },
  // 아메리카 — en · es · pt
  { c: [-95.37, 29.76], l: 'HOUSTON', main: true, dx: 10, dy: 12, a: 'start' },
  { c: [-99.13, 19.43], l: 'MEXICO CITY', main: true, dx: -10, dy: 12, a: 'end' },
  { c: [-46.63, -23.55], l: 'SÃO PAULO', main: true, dx: 10, dy: 12, a: 'start' },
];

/** 본사(KR) — 출발지만 진한 강조. (2026-10-28: 특정 나라 묶음을 따로 강조하지 않는다 — 시장별 민감도 배려) */
const FOCUS: Record<string, 1> = { '410': 1 };
/**
 * 언어판이 있는 시장 — 모두 같은 연한 강조. ISO 3166-1 numeric.
 * JP CN TW · VN TH ID SG MY · IN AE SA · TR RU PL DE AT CH IT FR ES PT GB · US MX BR AR CO CL · EG MA
 */
const SEA: Record<string, 1> = {
  '392': 1, '156': 1, '158': 1,
  '704': 1, '764': 1, '360': 1, '702': 1, '458': 1,
  '356': 1, '784': 1, '682': 1,
  '792': 1, '643': 1, '616': 1, '276': 1, '040': 1, '756': 1, '380': 1, '250': 1, '724': 1, '620': 1, '826': 1,
  '840': 1, '484': 1, '076': 1, '032': 1, '170': 1, '152': 1,
  '818': 1, '504': 1,
};

/**
 * 인터랙티브 3D 지구본 — d3-geo orthographic 투영을 canvas 2D로 직접 드로잉.
 * 드래그로 회전(상하 −75°~25° 클램프), 자동 회전 4°/s (드래그 후 1.8초 재개).
 */
export default function Globe() {
  const boxRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const { t } = useLang();
  const { paused, reduced } = useMotion();
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;

    let raf = 0;
    let disposed = false;
    let cleanupCanvas: (() => void) | undefined;
    // 화면 밖에서는 그리지 않는다 — 모바일 발열·배터리 절약
    let onScreen = false; // 첫 관찰 결과가 오기 전에는 그리지 않는다 (홈 첫 화면에서는 아래쪽이라 안 보임)
    const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; }, { rootMargin: '120px' });
    io.observe(box);

    fetch(MAP_URL)
      .then(r => {
        if (!r.ok) throw new Error('http ' + r.status);
        return r.json();
      })
      .then((topo: any) => {
        if (disposed) return;
        const countries = (feature(topo, topo.objects.countries) as unknown as {
          features: Feature<Geometry, { name?: string }>[];
        }).features;

        const cs = getComputedStyle(document.documentElement);
        const C = (k: string) => (cs.getPropertyValue(k) || '#888').trim();
        const P = {
          ocean: C('--color-accent-100'),
          grat: C('--color-accent-200'),
          land: C('--color-neutral-300'),
          edge: C('--color-bg'),
          focus: C('--color-accent-500'),
          sea: C('--color-accent-300'),
          arc: C('--color-accent-700'),
          ink: C('--color-accent-900'),
          ink2: C('--color-accent-800'),
          line: C('--color-neutral-400'),
        };

        const canvas = document.createElement('canvas');
        // pan-y: 세로 스와이프는 페이지 스크롤로 넘기고, 가로 드래그만 지구본 회전에 사용.
        // (touch-action:none이면 지구본 위에서 페이지가 스크롤되지 않아 모바일에서 갇힌다)
        canvas.style.cssText = 'width:100%;height:100%;display:block;cursor:grab;touch-action:pan-y';
        box.appendChild(canvas);
        const ctx = canvas.getContext('2d')!;

        const proj = geoOrthographic().clipAngle(90);
        const path = geoPath(proj, ctx);
        const grat = geoGraticule10();

        let W = 0;
        let H = 0;
        let dpr = 1;
        const size = () => {
          W = box.clientWidth;
          H = box.clientHeight;
          dpr = Math.min(window.devicePixelRatio || 1, 2);
          canvas.width = W * dpr;
          canvas.height = H * dpr;
          proj.scale(Math.min(W, H) / 2 - 12).translate([W / 2, H / 2]);
        };
        size();

        // 시작 시점: 부산을 중앙 약간 왼쪽에 두어 동아시아·동남아·인도까지 한 화면에 보이게
        const gst = { rot: [-105, -18] as [number, number], dragging: false, idle: 0, px: 0, py: 0, lastAuto: 0 };

        const draw = (now: number) => {
          proj.rotate(gst.rot);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, W, H);
          ctx.lineJoin = 'round';

          // 바다 + 외곽선
          ctx.beginPath();
          path({ type: 'Sphere' });
          ctx.fillStyle = P.ocean;
          ctx.globalAlpha = 0.5;
          ctx.fill();
          ctx.globalAlpha = 1;
          ctx.strokeStyle = P.line;
          ctx.lineWidth = 1;
          ctx.stroke();

          // 경위선
          ctx.beginPath();
          path(grat);
          ctx.strokeStyle = P.grat;
          ctx.lineWidth = 0.6;
          ctx.globalAlpha = 0.8;
          ctx.stroke();
          ctx.globalAlpha = 1;

          countries.forEach(d => {
            const id = String(d.id);
            ctx.beginPath();
            path(d);
            ctx.fillStyle = FOCUS[id] ? P.focus : SEA[id] ? P.sea : P.land;
            ctx.globalAlpha = FOCUS[id] ? 0.92 : SEA[id] ? 0.88 : 0.6;
            ctx.fill();
            ctx.globalAlpha = 1;
            ctx.strokeStyle = P.edge;
            ctx.lineWidth = 0.5;
            ctx.stroke();
          });

          // 부산 발 대시 노선 (애니메이션)
          ctx.setLineDash([5, 5]);
          ctx.lineDashOffset = -((now / 90) % 10);
          CITY.slice(1).forEach(m => {
            ctx.beginPath();
            path({ type: 'LineString', coordinates: [BUSAN, m.c] });
            ctx.strokeStyle = P.arc;
            ctx.lineWidth = 1.3;
            ctx.globalAlpha = 0.8;
            ctx.stroke();
            ctx.globalAlpha = 1;
          });
          ctx.setLineDash([]);

          // 도시 크로스헤어 + 모노 라벨 (종이색 헤일로)
          const ctr: [number, number] = [-gst.rot[0], -gst.rot[1]];
          ctx.font = '600 9.5px ui-monospace,Menlo,Consolas,monospace';
          CITY.forEach(m => {
            if (geoDistance(m.c, ctr) > 1.42) return;
            const p = proj(m.c);
            if (!p) return;
            const ink = m.main ? P.ink : P.ink2;
            ctx.strokeStyle = ink;
            ctx.lineWidth = m.main ? 1.4 : 1;
            ctx.beginPath();
            ctx.moveTo(p[0] - 5, p[1]);
            ctx.lineTo(p[0] + 5, p[1]);
            ctx.moveTo(p[0], p[1] - 5);
            ctx.lineTo(p[0], p[1] + 5);
            ctx.stroke();
            if (m.main) {
              ctx.beginPath();
              ctx.arc(p[0], p[1], 8, 0, 6.3);
              ctx.stroke();
            }
            ctx.textAlign = m.a;
            ctx.strokeStyle = P.edge;
            ctx.lineWidth = 3;
            ctx.lineJoin = 'round';
            ctx.strokeText(m.l, p[0] + m.dx, p[1] + m.dy);
            ctx.fillStyle = ink;
            ctx.fillText(m.l, p[0] + m.dx, p[1] + m.dy);
          });
        };

        draw(0);

        const onDown = (ev: PointerEvent) => {
          gst.dragging = true;
          gst.px = ev.clientX;
          gst.py = ev.clientY;
          canvas.style.cursor = 'grabbing';
          canvas.setPointerCapture?.(ev.pointerId);
        };
        const onMove = (ev: PointerEvent) => {
          if (!gst.dragging) return;
          // 끄는 방향 그대로 회전
          gst.rot[0] += (ev.clientX - gst.px) * 0.35;
          gst.rot[1] = Math.max(-75, Math.min(25, gst.rot[1] - (ev.clientY - gst.py) * 0.3));
          gst.px = ev.clientX;
          gst.py = ev.clientY;
          gst.idle = performance.now();
          draw(performance.now());
        };
        const onUp = () => {
          gst.dragging = false;
          canvas.style.cursor = 'grab';
        };
        const onResize = () => {
          size();
          draw(performance.now());
        };
        canvas.addEventListener('pointerdown', onDown);
        canvas.addEventListener('pointermove', onMove);
        canvas.addEventListener('pointerup', onUp);
        canvas.addEventListener('pointercancel', onUp);
        window.addEventListener('resize', onResize);

        cleanupCanvas = () => {
          canvas.removeEventListener('pointerdown', onDown);
          canvas.removeEventListener('pointermove', onMove);
          canvas.removeEventListener('pointerup', onUp);
          canvas.removeEventListener('pointercancel', onUp);
          window.removeEventListener('resize', onResize);
          canvas.remove();
        };

        if (reducedRef.current) return;
        let last = performance.now();
        const loop = (now: number) => {
          // 초당 30장까지만 (자동 회전 4°/s라 그 이상은 눈에 차이가 없다) — 회전량은 그린 간격만큼
          if (onScreen && !document.hidden && !gst.dragging && !pausedRef.current && (!gst.idle || now - gst.idle > 1800) && now - gst.lastAuto >= 33) {
            const dt = Math.min(0.1, (now - last) / 1000);
            last = now;
            gst.lastAuto = now;
            gst.rot[0] += dt * 4; // 자동 회전 4°/s
            draw(now);
          } else if (now - last > 100) {
            last = now; // 멈춰 있던 시간은 회전에 넣지 않는다
          }
          raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
      })
      .catch(() => setFailed(true));

    return () => {
      disposed = true;
      io.disconnect();
      cancelAnimationFrame(raf);
      cleanupCanvas?.();
    };
  }, []);

  return (
    <>
      <div
        ref={boxRef}
        id="osMap"
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%,-50%)',
          height: '100%',
          aspectRatio: '1 / 1',
          maxWidth: '100%',
        }}
      />
      {failed && (
        <p
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%,-50%)',
            textAlign: 'center',
            fontSize: 14,
            color: 'color-mix(in srgb, var(--color-text) 60%, transparent)',
            margin: 0,
            padding: '0 20px',
          }}
        >
          {t.mapFail}
        </p>
      )}
    </>
  );
}
