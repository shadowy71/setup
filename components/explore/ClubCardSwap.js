'use client';

import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ClubCard } from '@/components/clubs/ClubCard';

/** Adapted from the supplied CardSwap showcase: real club links remain the cards. */
export function ClubCardSwap({ clubs, delay = 6000 }) {
  const [active, setActive] = useState(0);
  const [enhanced, setEnhanced] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [paused, setPaused] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [inView, setInView] = useState(false);
  const [visible, setVisible] = useState(false);
  const stage = useRef(null);
  const cards = useRef([]);
  const lastActive = useRef(null);
  const total = clubs.length;

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const syncMotion = () => setReduced(!media || media.matches);
    const syncVisibility = () => setVisible(document.visibilityState === 'visible');
    syncMotion();
    syncVisibility();
    media?.addEventListener?.('change', syncMotion);
    document.addEventListener('visibilitychange', syncVisibility);
    const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.2 });
    if (stage.current && observer) observer.observe(stage.current);
    else setInView(true);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEnhanced(true);
    return () => { media?.removeEventListener?.('change', syncMotion); document.removeEventListener('visibilitychange', syncVisibility); observer?.disconnect(); };
  }, []);

  useEffect(() => {
    if (!enhanced || total < 2 || reduced || paused || userPaused || !visible || !inView) return undefined;
    const timer = window.setInterval(() => setActive((index) => (index + 1) % total), Math.max(delay, 2500));
    return () => window.clearInterval(timer);
  }, [enhanced, total, reduced, paused, userPaused, visible, inView, delay]);

  useEffect(() => {
    if (!enhanced) return undefined;
    const timeline = gsap.timeline();
    cards.current.slice(0, total).forEach((node, index) => {
      if (!node) return;
      const slot = (index - active + total) % total;
      const position = { x: slot * 16, y: -slot * 12, z: -slot * 45, zIndex: total - slot, skewY: reduced ? 0 : 1.5, transformOrigin: 'center center' };
      if (lastActive.current === null || reduced) gsap.set(node, position);
      else if (index === lastActive.current) {
        // The outgoing card dips before slipping behind the stack, as in the
        // supplied showcase, but travels less so it stays inside the layout.
        timeline.to(node, { y: '+=38', opacity: 0.55, duration: 0.22, ease: 'power2.in' }, 0);
        timeline.set(node, { zIndex: position.zIndex }, 0.22);
        timeline.to(node, { ...position, opacity: 1, duration: 0.46, ease: 'power2.out' }, 0.22);
      } else timeline.to(node, { ...position, duration: 0.58, ease: 'power2.inOut', overwrite: 'auto' }, 0.1);
    });
    lastActive.current = active;
    return () => timeline.kill();
  }, [active, enhanced, reduced, total]);

  const move = (direction) => setActive((index) => (index + direction + total) % total);
  return (
    <div className="club-swap" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocusCapture={() => setPaused(true)} onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false); }}>
      <div className="club-swap__stage explore-clubs-grid" ref={stage} data-enhanced={enhanced || undefined}>
        {clubs.map((club, index) => (
          <div key={club.slug || club.id} className="club-swap__card" ref={(node) => { cards.current[index] = node; }} aria-hidden={enhanced && index !== active ? true : undefined} inert={enhanced && index !== active ? true : undefined}>
            <ClubCard club={club} showRecruitmentStatus={false} />
          </div>
        ))}
      </div>
      {enhanced && total > 1 ? <div className="club-swap__controls" aria-label="Club cards">
        <button type="button" onClick={() => move(-1)} aria-label="Previous club">←</button>
        <span aria-live="off">{active + 1} / {total}</span>
        <button type="button" onClick={() => move(1)} aria-label="Next club">→</button>
        {!reduced ? <button type="button" className="club-swap__pause" onClick={() => setUserPaused((value) => !value)} aria-pressed={userPaused}>{userPaused ? 'Play' : 'Pause'}</button> : null}
      </div> : null}
    </div>
  );
}
