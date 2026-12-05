'use client';

// Adapted from React Bits OptionWheel (JavaScript + CSS): https://reactbits.dev/
// The animated arc and input model are retained; activation is separate from
// selection so scrolling the wheel never follows a link unexpectedly.
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import './OptionWheel.css';

export default function OptionWheel({ items = [], defaultSelected = 0, onChange, onActivate, ariaLabel = 'Menu options', textColor = 'var(--color-muted)', activeColor = 'var(--color-ink)', side = 'left', fontSize = 1.15, spacing = 2.7, curve = 0.75, tilt = 6, blur = 0, fade = 0.22, minOpacity = 0.15, smoothing = 160, inset = 26, loop = false, draggable = true, className = '' }) {
  const root = useRef(null); const nodes = useRef([]); const pos = useRef(defaultSelected); const target = useRef(defaultSelected);
  const raf = useRef(null); const last = useRef(0); const timer = useRef(null); const drag = useRef(null); const moved = useRef(false);
  const selectedRef = useRef(defaultSelected); const callback = useRef(onChange); const config = useRef({}); const id = useId().replace(/:/g, '');
  const [selected, setSelected] = useState(defaultSelected); const [dragging, setDragging] = useState(false);
  useEffect(() => { callback.current = onChange; });
  useEffect(() => { config.current = { items, count: items.length, rowH: Math.max(fontSize * spacing * (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16), 1), curve, tilt, blur, fade, minOpacity, side, loop, smoothing }; }, [items, fontSize, spacing, curve, tilt, blur, fade, minOpacity, side, loop, smoothing]);
  const frame = useCallback(function tick(now) {
    const cfg = config.current; const dt = Math.min((now - last.current) / 1000, .05); last.current = now;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const next = reduced ? target.current : pos.current + (target.current - pos.current) * (1 - Math.exp(-dt / (Math.max(cfg.smoothing, 1) / 1000)));
    const settled = Math.abs(target.current - next) < .001; pos.current = settled ? target.current : next;
    const tiltRad = cfg.tilt * Math.PI / 180; const radius = tiltRad > .0005 ? cfg.rowH / tiltRad : 0; const mirror = cfg.side === 'right' ? -1 : 1;
    nodes.current.forEach((el, i) => {
      if (!el) return; let d = i - pos.current;
      if (cfg.loop && cfg.count > 1) { d = ((d % cfg.count) + cfg.count) % cfg.count; if (d > cfg.count / 2) d -= cfg.count; }
      const dist = Math.abs(d); const angle = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, d * tiltRad));
      const y = radius ? radius * Math.sin(angle) : d * cfg.rowH; const x = radius ? -mirror * radius * (1 - Math.cos(angle)) * cfg.curve : 0;
      el.style.transform = `translate(${x.toFixed(2)}px, calc(${y.toFixed(2)}px - 50%)) rotate(${(mirror * angle * 180 / Math.PI).toFixed(2)}deg)`;
      el.style.opacity = String(Math.max(cfg.minOpacity, 1 - dist * cfg.fade)); el.style.filter = cfg.blur ? `blur(${(dist * cfg.blur).toFixed(2)}px)` : 'none';
      el.style.setProperty('--ow-p', Math.max(0, 1 - Math.min(dist, 1)).toFixed(4));
      el.style.visibility = dist > 3 ? 'hidden' : 'visible';
    });
    raf.current = settled || reduced ? null : requestAnimationFrame(tick);
  }, []);
  const apply = useCallback((value, snap = true) => {
    const cfg = config.current; if (!cfg.count) return; let v = cfg.loop ? value : Math.min(Math.max(value, 0), cfg.count - 1); if (snap) v = Math.round(v);
    target.current = v; const index = ((Math.round(v) % cfg.count) + cfg.count) % cfg.count;
    if (index !== selectedRef.current) { selectedRef.current = index; setSelected(index); callback.current?.(index, cfg.items[index]); }
    if (raf.current != null) cancelAnimationFrame(raf.current); last.current = performance.now(); raf.current = requestAnimationFrame(frame);
  }, [frame]);
  useEffect(() => { apply(target.current, false); return () => { if (raf.current != null) cancelAnimationFrame(raf.current); if (timer.current) clearTimeout(timer.current); }; }, [apply, items, fontSize, spacing, curve, tilt, blur, fade, minOpacity, side, loop, smoothing]);
  useEffect(() => {
    const el = root.current; if (!el) return undefined;
    const wheel = (e) => { e.preventDefault(); const delta = e.deltaMode === 1 ? e.deltaY * 24 : e.deltaY; apply(target.current + Math.max(-1, Math.min(1, delta / config.current.rowH)), false); clearTimeout(timer.current); timer.current = setTimeout(() => apply(target.current), 140); };
    el.addEventListener('wheel', wheel, { passive: false }); return () => el.removeEventListener('wheel', wheel);
  }, [apply]);
  return <div ref={root} role="listbox" tabIndex={0} aria-label={ariaLabel} aria-activedescendant={`${id}-option-${selected}`} className={`option-wheel${side === 'right' ? ' option-wheel--right' : ''}${dragging ? ' option-wheel--dragging' : ''} ${className}`} style={{ '--ow-text-color': textColor, '--ow-active-color': activeColor, '--ow-font-size': `${fontSize}rem`, '--ow-inset': `${inset}px` }}
    onKeyDown={(e) => { if (['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'].includes(e.key)) { e.preventDefault(); apply(Math.round(target.current) + (e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 1)); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onActivate?.(selectedRef.current); } }}
    onPointerDown={(e) => { if (!draggable || (e.pointerType === 'mouse' && e.button !== 0)) return; drag.current = { y: e.clientY, start: target.current, id: e.pointerId }; moved.current = false; setDragging(true); }}
    onPointerMove={(e) => { if (!drag.current) return; const dy = e.clientY - drag.current.y; if (!moved.current && Math.abs(dy) > 6) { moved.current = true; root.current?.setPointerCapture?.(drag.current.id); } if (moved.current) apply(drag.current.start - dy / config.current.rowH, false); }}
    onPointerUp={() => { if (!drag.current) return; drag.current = null; setDragging(false); if (moved.current) apply(target.current); }} onPointerCancel={() => { drag.current = null; setDragging(false); apply(target.current); }}>
    {items.map((label, index) => <div id={`${id}-option-${index}`} key={`${label}-${index}`} ref={(el) => { nodes.current[index] = el; }} role="option" aria-selected={selected === index} className={`option-wheel__item${selected === index ? ' option-wheel__item--selected' : ''}`} onClick={() => { if (moved.current) return; apply(index); onActivate?.(index); }}>{label}</div>)}
  </div>;
}
