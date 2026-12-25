'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import {
  COMET_TAIL_DOTS,
  COMET_TAIL_UNITS,
  beamJitter,
  cometEnvelope,
  cometProgress,
  getBeamLut,
  parseSeconds,
  pointAtLength,
} from '@/lib/atmosphere/beam-geometry';

/**
 * Gradient pairs per trail grade — the same blue / cyan / violet glow tokens
 * the guidelines' trails have always used (resolved from the theme in
 * `app/styles/background-beams.css`).
 */
const COMET_GRADIENTS = {
  a: ['var(--beam-glow-1)', 'var(--beam-glow-2)'],
  b: ['var(--beam-glow-2)', 'var(--beam-glow-1)'],
  c: ['var(--beam-glow-3)', 'var(--beam-glow-2)'],
};

const fmt = (n) => n.toFixed(2);
const round3 = (n) => Number(n.toFixed(3));

/** Particle radius in user units: full near the head, tapering to nothing. */
function dotRadius(u) {
  return (0.2 + 0.95 * Math.pow(1 - u, 0.9)).toFixed(3);
}

/** Particle opacity ramp: a natural fade toward the tail's end. */
function dotOpacity(u) {
  return (0.9 * Math.pow(1 - u, 1.15)).toFixed(3);
}

const frontClass = (u) =>
  `background-beams__comet-dot background-beams__comet-dot--${u <= 0.3 ? 'front' : 'back'}`;

function headTransform(point) {
  const deg = ((point.angle * 180) / Math.PI).toFixed(1);
  return `translate(${fmt(point.x)} ${fmt(point.y)}) rotate(${deg})`;
}

/**
 * Comet field — luminous particles that travel the beam guidelines.
 *
 * Each comet is bound to one guideline (`comet.index` → `BEAM_PATHS[index]`,
 * the same data that draws the visible white mesh): its head is placed by
 * arc length on that beam's lookup table, its tail particles sit at shorter
 * arc lengths on the *same* table (so the trail bends with the curve), and
 * the head ellipse rotates to the local tangent. Nothing about a comet's
 * position is guessed from viewport diagonals or keyframes.
 *
 * Animation is a single `requestAnimationFrame` loop shared by all comets,
 * advanced by elapsed timestamps (consistent across refresh rates, and
 * capped so a backgrounded tab resumes without a jump). It writes only
 * `transform` attributes and one root `opacity` — no React state, no layout
 * reads per frame — and parks itself when the layer is hidden (reduced
 * motion, timetable page, hidden tab) via IntersectionObserver /
 * MediaQueryList / visibilitychange, all cleaned up on unmount.
 *
 * Positions are computed in the SVG user space shared with the guidelines,
 * so the viewBox mapping keeps comet and curve aligned through any resize.
 */
function CometRouteSync({ syncRef }) {
  const pathname = usePathname();
  useEffect(() => {
    syncRef.current?.();
  }, [pathname, syncRef]);
  return null;
}

export function CometField({ comets }) {
  const groupRef = useRef(null);
  const syncRef = useRef(null);

  // Server-render the comets at their mount phase (clock 0), the exact state
  // the loop starts from, so hydration and the first frame never jump.
  const body = comets.map((comet, ci) => {
    const lut = getBeamLut(comet.index);
    const duration = parseSeconds(comet.dur);
    const delay = Number.parseFloat(comet.delay) || 0;
    const progress = cometProgress(0, duration, delay);
    const headDistance = progress * lut.length;
    const head = pointAtLength(lut, headDistance);
    const [c1, c2] = COMET_GRADIENTS[comet.grad] || COMET_GRADIENTS.a;
    const opacity = round3(cometEnvelope(progress) * beamJitter(comet.index));

    const dots = Array.from({ length: COMET_TAIL_DOTS }, (_, k) => {
      const j = k + 1;
      const u = (j - 0.5) / COMET_TAIL_DOTS;
      const point = pointAtLength(lut, headDistance - u * COMET_TAIL_UNITS);
      return (
        <circle
          key={`dot-${j}`}
          className={frontClass(u)}
          data-comet={ci}
          data-dot={j}
          r={dotRadius(u)}
          opacity={dotOpacity(u)}
          transform={`translate(${fmt(point.x)} ${fmt(point.y)})`}
        />
      );
    });

    return (
      <g
        key={`comet-${comet.index}`}
        className="background-beams__comet"
        data-comet-root={ci}
        data-beam={comet.index}
        style={{ '--comet-c1': c1, '--comet-c2': c2, opacity }}
      >
        {dots}
        <circle
          className="background-beams__comet-glow background-beams__comet-glow--outer"
          data-comet={ci}
          data-glow
          r="2.6"
          transform={`translate(${fmt(head.x)} ${fmt(head.y)})`}
        />
        <circle
          className="background-beams__comet-glow background-beams__comet-glow--mid"
          data-comet={ci}
          data-glow
          r="1.5"
          transform={`translate(${fmt(head.x)} ${fmt(head.y)})`}
        />
        <ellipse
          className="background-beams__comet-core"
          data-comet={ci}
          rx="2.1"
          ry="1"
          transform={headTransform(head)}
        />
      </g>
    );
  });

  const group = (
    <g ref={groupRef} className="background-beams__comets">
      <CometRouteSync syncRef={syncRef} />
      {body}
    </g>
  );

  useEffect(() => {
    const root = groupRef.current;
    if (!root || typeof window === 'undefined') return undefined;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const states = Array.from(root.querySelectorAll('[data-comet-root]')).map((node, ci) => {
      const comet = comets[ci];
      return {
        node,
        core: node.querySelector('.background-beams__comet-core'),
        glows: Array.from(node.querySelectorAll('[data-glow]')),
        dots: Array.from(node.querySelectorAll('[data-dot]')).map((el) => ({
          el,
          u: (Number(el.dataset.dot) - 0.5) / COMET_TAIL_DOTS,
        })),
        lut: getBeamLut(comet.index),
        duration: parseSeconds(comet.dur),
        delay: Number.parseFloat(comet.delay) || 0,
        jitter: beamJitter(comet.index),
      };
    });
    if (!states.length) return undefined;

    const readDisplayed = () => {
      if (typeof getComputedStyle !== 'function') return true;
      const cs = getComputedStyle(root);
      return cs.display !== 'none' && cs.visibility !== 'hidden';
    };

    let rafId = 0;
    let lastTimestamp = null;
    let elapsed = 0;
    let onScreen = false;
    let displayed = readDisplayed();

    const paint = () => {
      for (const state of states) {
        const progress = cometProgress(elapsed, state.duration, state.delay);
        const headDistance = progress * state.lut.length;
        const head = pointAtLength(state.lut, headDistance);
        const tx = fmt(head.x);
        const ty = fmt(head.y);
        state.core.setAttribute('transform', headTransform(head));
        for (const glow of state.glows) glow.setAttribute('transform', `translate(${tx} ${ty})`);
        for (const dot of state.dots) {
          const point = pointAtLength(state.lut, headDistance - dot.u * COMET_TAIL_UNITS);
          dot.el.setAttribute('transform', `translate(${fmt(point.x)} ${fmt(point.y)})`);
        }
        state.node.style.opacity = String(round3(cometEnvelope(progress) * state.jitter));
      }
    };

    const isActive = () => onScreen && displayed && !reduceMotion.matches && !document.hidden;

    const frame = (timestamp) => {
      rafId = 0;
      if (!isActive()) return;
      if (lastTimestamp === null) lastTimestamp = timestamp;
      // Elapsed-time advance, capped so resuming from a stall never jumps.
      elapsed += Math.min((timestamp - lastTimestamp) / 1000, 0.05);
      lastTimestamp = timestamp;
      paint();
      rafId = requestAnimationFrame(frame);
    };

    const start = () => {
      if (!rafId && isActive()) rafId = requestAnimationFrame(frame);
    };
    const stop = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
      lastTimestamp = null;
    };
    const sync = () => {
      displayed = readDisplayed();
      if (isActive()) start();
      else stop();
    };

    const handleIntersect = (entries) => {
      const latest = entries[entries.length - 1];
      if (latest) onScreen = latest.isIntersecting;
      sync();
    };

    const supportsObserver = typeof IntersectionObserver === 'function';
    const observer = supportsObserver
      ? new IntersectionObserver(handleIntersect)
      : null;
    if (observer) observer.observe(root);
    else onScreen = true;

    syncRef.current = sync;
    reduceMotion.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);

    paint();
    sync();

    return () => {
      syncRef.current = null;
      stop();
      if (observer) observer.disconnect();
      reduceMotion.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [comets]);

  return group;
}
