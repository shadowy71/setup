'use client';

// Adapted from React Bits GooeyNav (JavaScript + CSS): https://reactbits.dev/
// Only the travelling/merging droplet effect is used. The real links, active
// state, colors and stationary appearance remain owned by Campus+'s dock.
import { forwardRef, useCallback, useEffect, useId, useImperativeHandle, useRef } from 'react';
import './GooeyNav.css';

const DROPS = 10;
const DURATION = 600;
const ease = (t) => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const bezier = (a, b, c, d, t) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; };

const GooeyNav = forwardRef(function GooeyNav({ containerRef, activeIndex }, ref) {
  const svg = useRef(null);
  const animation = useRef(null);
  const lastIndex = useRef(activeIndex);
  const filterId = `dock-goo-${useId().replace(/:/g, '')}`;

  const stop = useCallback(() => {
    if (animation.current != null) cancelAnimationFrame(animation.current);
    animation.current = null;
    if (svg.current) svg.current.style.visibility = 'hidden';
  }, []);

  const move = useCallback((next) => {
    const from = lastIndex.current;
    if (from === next) return;
    lastIndex.current = next;
    stop();
    if (from == null || next == null || from < 0 || next < 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const box = containerRef.current; const layer = svg.current;
    const links = box?.querySelectorAll('.tab-item'); const a = links?.[from]; const b = links?.[next];
    if (!box || !layer || !a || !b) return;
    const bounds = box.getBoundingClientRect(); const r1 = a.getBoundingClientRect(); const r2 = b.getBoundingClientRect();
    if (!bounds.width || !bounds.height || !r1.width || !r2.width) return;
    const start = { x: r1.left - bounds.left + r1.width / 2, y: r1.top - bounds.top + r1.height / 2 };
    const end = { x: r2.left - bounds.left + r2.width / 2, y: r2.top - bounds.top + r2.height / 2 };
    const shapes = layer.querySelectorAll('rect'); const droplets = layer.querySelectorAll('circle');
    const width = Math.min(r1.width * .66, 42); const height = Math.min(r1.height * .54, 31);
    layer.setAttribute('viewBox', `0 0 ${bounds.width} ${bounds.height}`);
    layer.style.visibility = 'visible';
    const begin = performance.now();
    const render = (now) => {
      const t = Math.min(1, Math.max(0, (now - begin) / DURATION));
      const shrink = Math.max(0, 1 - t * 3.2); const grow = Math.max(0, (t - .58) / .42);
      for (const [i, state] of [{ point: start, scale: shrink }, { point: end, scale: grow }].entries()) {
        const w = width * state.scale; const h = height * state.scale;
        shapes[i].setAttribute('x', String(state.point.x - w / 2)); shapes[i].setAttribute('y', String(state.point.y - h / 2));
        shapes[i].setAttribute('width', String(w)); shapes[i].setAttribute('height', String(h)); shapes[i].setAttribute('rx', String(h / 2));
      }
      droplets.forEach((node, i) => {
        const delay = (i % 4) * .035; const progress = Math.max(0, Math.min(1, (t - delay) / (1 - delay)));
        const p = ease(progress); const swing = ((i % 5) - 2) * 5; const direction = i % 2 ? 1 : -1;
        const x = bezier(start.x, start.x + (end.x - start.x) * .22, start.x + (end.x - start.x) * .78, end.x, p);
        const y = bezier(start.y, start.y + direction * (7 + Math.abs(swing)), end.y + swing, end.y, p);
        const size = (3.4 + i % 3) * Math.min(1, progress * 7, (1 - progress) * 7);
        node.setAttribute('cx', String(x)); node.setAttribute('cy', String(y)); node.setAttribute('r', String(Math.max(0, size)));
      });
      if (t < 1) animation.current = requestAnimationFrame(render); else stop();
    };
    animation.current = requestAnimationFrame(render);
  }, [containerRef, stop]);

  useImperativeHandle(ref, () => ({ move }), [move]);
  useEffect(() => { move(activeIndex); }, [activeIndex, move]);
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => { if (reduce.matches) stop(); };
    reduce.addEventListener?.('change', onChange);
    window.addEventListener('resize', stop);
    return () => { reduce.removeEventListener?.('change', onChange); window.removeEventListener('resize', stop); stop(); };
  }, [stop]);
  return <svg ref={svg} className="bottom-dock-goo" aria-hidden="true" focusable="false">
    <defs><filter id={filterId} x="-20%" y="-40%" width="140%" height="180%" colorInterpolationFilters="sRGB"><feGaussianBlur in="SourceGraphic" stdDeviation="3" result="blur" /><feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7" /></filter></defs>
    <g filter={`url(#${filterId})`}><rect /><rect />{Array.from({ length: DROPS }, (_, i) => <circle key={i} r="0" />)}</g>
  </svg>;
});
export default GooeyNav;
