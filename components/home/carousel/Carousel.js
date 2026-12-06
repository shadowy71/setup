'use client';

// Adapted from React Bits Carousel (JavaScript + CSS): https://reactbits.dev/components/carousel
// Compact, content-sized slides keep the full Home stream and its controls intact.
import { useCallback, useEffect, useRef, useState } from 'react';
import './Carousel.css';

const wrap = (value, count) => ((value % count) + count) % count;

export default function Carousel({ items, autoplayDelay = 8000, label = 'Recent posts' }) {
  const root = useRef(null);
  const touch = useRef(null);
  const [selected, setSelected] = useState(() => items[0]?.key ?? null);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [documentVisible, setDocumentVisible] = useState(true);
  const index = Math.max(0, items.findIndex((item) => item.key === selected));
  const count = items.length;
  const go = useCallback((offset) => {
    if (!count) return;
    setSelected(items[wrap(index + offset, count)].key);
  }, [count, index, items]);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(media.matches);
    sync(); media.addEventListener?.('change', sync);
    const changeVisibility = () => setDocumentVisible(!document.hidden);
    changeVisibility(); document.addEventListener('visibilitychange', changeVisibility);
    const node = root.current;
    const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver((entries) => setVisible(entries.some((entry) => entry.isIntersecting)), { threshold: 0.3 });
    if (node && observer) observer.observe(node);
    else setVisible(true);
    return () => { media.removeEventListener?.('change', sync); document.removeEventListener('visibilitychange', changeVisibility); observer?.disconnect(); };
  }, []);

  useEffect(() => {
    if (count < 2 || paused || hovered || focused || !visible || !documentVisible || reduced) return undefined;
    const timer = window.setTimeout(() => go(1), Math.max(1000, autoplayDelay));
    return () => window.clearTimeout(timer);
  }, [autoplayDelay, count, documentVisible, focused, go, hovered, paused, reduced, visible]);

  if (!count) return null;
  return (
    <section ref={root} className="home-carousel" role="region" aria-roledescription="carousel" aria-label={label}
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
      onKeyDown={(event) => {
        if (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); go(event.key === 'ArrowRight' ? 1 : -1); }
      }}>
      <div className="home-carousel__header"><span className="home-carousel__label">Campus feed highlights</span>
        {count > 1 && !reduced ? <button type="button" className="home-carousel__pause" onClick={() => setPaused((value) => !value)}>{paused ? 'Play rotation' : 'Pause rotation'}</button> : null}
      </div>
      <div className="home-carousel__viewport" aria-live="off"
        onPointerDown={(event) => { if (event.pointerType !== 'mouse') touch.current = { x: event.clientX, y: event.clientY }; }}
        onPointerUp={(event) => { const start = touch.current; touch.current = null; if (!start) return; const dx = event.clientX - start.x; const dy = event.clientY - start.y; if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) { setPaused(true); go(dx < 0 ? 1 : -1); } }}
        onPointerCancel={() => { touch.current = null; }}>
        {items.map((item, i) => <div key={item.key} className="home-carousel__slide" data-active={i === index ? 'true' : undefined} aria-hidden={i !== index} inert={i !== index} role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${count}`}>{item.content}</div>)}
      </div>
      {count > 1 ? <div className="home-carousel__controls" aria-label="Post carousel controls">
        <button type="button" aria-label="Previous post" onClick={() => { setPaused(true); go(-1); }}>←</button>
        <span className="home-carousel__counter" aria-live={paused ? "polite" : "off"}>{index + 1} / {count}</span>
        <button type="button" aria-label="Next post" onClick={() => { setPaused(true); go(1); }}>→</button>
      </div> : null}
    </section>
  );
}
