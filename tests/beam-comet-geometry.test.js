import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  ACTIVE_TRAILS,
  BackgroundBeams,
} from '@/components/atmosphere/BackgroundBeams';
import {
  BEAM_COUNT,
  BEAM_PATHS,
  BEAM_SEGMENTS,
  BEAM_VIEWBOX,
  COMET_TAIL_DOTS,
  COMET_TAIL_UNITS,
  beamJitter,
  beamPathD,
  buildBeamSegments,
  cometEnvelope,
  cometProgress,
  cubicAt,
  derivativeAt,
  getBeamLut,
  pointAtLength,
  sliceScale,
} from '@/lib/atmosphere/beam-geometry';

/** Straight-line distance from a point to a polyline (the LUT chord path). */
function polylineDistance(lut, x, y) {
  let best = Infinity;
  for (let i = 0; i < lut.xs.length - 1; i += 1) {
    const ax = lut.xs[i];
    const ay = lut.ys[i];
    const bx = lut.xs[i + 1];
    const by = lut.ys[i + 1];
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy;
    const t = len2 > 0 ? Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / len2)) : 0;
    const px = ax + t * dx;
    const py = ay + t * dy;
    best = Math.min(best, Math.hypot(x - px, y - py));
  }
  return best;
}

/** Closest point on the analytic curve — independent of the LUT.
 *  Coarse t-sampling brackets the minimum, then a ternary search refines it
 *  so the reported distance is the true curve distance, not sample spacing. */
function analyticNearest(segments, x, y) {
  const N = 2000;
  const distAt = (segment, t) => {
    const [cx, cy] = cubicAt(segment, t);
    return Math.hypot(x - cx, y - cy);
  };
  let best = { dist: Infinity, segment: 0, t: 0 };
  segments.forEach((segment, si) => {
    for (let i = 0; i <= N; i += 1) {
      const t = i / N;
      const dist = distAt(segment, t);
      if (dist < best.dist) best = { dist, segment: si, t };
    }
  });
  const segment = segments[best.segment];
  let lo = Math.max(0, best.t - 1 / N);
  let hi = Math.min(1, best.t + 1 / N);
  for (let i = 0; i < 60; i += 1) {
    const m1 = lo + (hi - lo) / 3;
    const m2 = hi - (hi - lo) / 3;
    if (distAt(segment, m1) < distAt(segment, m2)) hi = m2;
    else lo = m1;
  }
  const t = (lo + hi) / 2;
  const [cx, cy] = cubicAt(segment, t);
  return { dist: Math.hypot(x - cx, y - cy), segment: best.segment, t };
}

function analyticDistance(segments, x, y) {
  return analyticNearest(segments, x, y).dist;
}

describe('beam guideline geometry (shared by mesh and comets)', () => {
  it('reproduces the legacy guideline path strings byte for byte', () => {
    expect(BEAM_COUNT).toBe(48);
    expect(BEAM_PATHS).toHaveLength(BEAM_COUNT);
    expect(buildBeamSegments()).toEqual(BEAM_SEGMENTS);

    for (let index = 0; index < BEAM_COUNT; index += 1) {
      const x0 = -380 + index * 12;
      const y0 = -189 - index * 6;
      const legacy =
        `M${x0} ${y0}` +
        `C${x0} ${y0} ${x0 + 68} ${y0 + 405} ${x0 + 532} ${y0 + 532}` +
        `C${x0 + 996} ${y0 + 659} ${x0 + 1064} ${y0 + 1064} ${x0 + 1064} ${y0 + 1064}`;
      expect(BEAM_PATHS[index]).toBe(legacy);
      expect(beamPathD(BEAM_SEGMENTS[index])).toBe(legacy);
    }
  });

  it('builds arc-length tables whose length and endpoints match the analytic curve', () => {
    for (let index = 0; index < BEAM_COUNT; index += 3) {
      const lut = getBeamLut(index);
      expect(lut.xs.length).toBe(lut.cum.length);
      expect(lut.length).toBeGreaterThan(500);

      // Cumulative lengths are strictly increasing.
      for (let i = 1; i < lut.cum.length; i += 1) {
        expect(lut.cum[i]).toBeGreaterThan(lut.cum[i - 1]);
      }

      // Endpoints of the LUT are the endpoints of the analytic curve.
      const segments = BEAM_SEGMENTS[index];
      expect(lut.xs[0]).toBeCloseTo(segments[0].p0[0], 6);
      expect(lut.ys[0]).toBeCloseTo(segments[0].p0[1], 6);
      expect(lut.xs.at(-1)).toBeCloseTo(segments[1].p3[0], 6);
      expect(lut.ys.at(-1)).toBeCloseTo(segments[1].p3[1], 6);
    }
  });

  it('keeps every sampled comet position on the analytic guideline curve', () => {
    for (const { index } of ACTIVE_TRAILS) {
      const lut = getBeamLut(index);
      for (let k = 0; k <= 200; k += 1) {
        const distance = (k / 200) * lut.length;
        const point = pointAtLength(lut, distance);
        // On the chord polyline…
        expect(polylineDistance(lut, point.x, point.y)).toBeLessThan(1e-9);
        // …and within a fraction of a pixel of the true Bézier at any scale.
        expect(analyticDistance(BEAM_SEGMENTS[index], point.x, point.y)).toBeLessThan(0.05);
      }
    }
  });

  it('clamps overrunning distances to the path ends instead of wrapping', () => {
    const lut = getBeamLut(ACTIVE_TRAILS[0].index);
    const start = pointAtLength(lut, -500);
    const end = pointAtLength(lut, lut.length + 500);
    expect(start.x).toBeCloseTo(lut.xs[0], 6);
    expect(start.y).toBeCloseTo(lut.ys[0], 6);
    expect(end.x).toBeCloseTo(lut.xs.at(-1), 6);
    expect(end.y).toBeCloseTo(lut.ys.at(-1), 6);
  });

  it('aligns the comet head orientation with the local tangent of the path', () => {
    for (const { index } of ACTIVE_TRAILS) {
      const lut = getBeamLut(index);
      for (let k = 1; k < 40; k += 1) {
        const distance = (k / 40) * lut.length;
        const head = pointAtLength(lut, distance);
        const nearest = analyticNearest(BEAM_SEGMENTS[index], head.x, head.y);
        expect(nearest.dist).toBeLessThan(0.05);

        const [dx, dy] = derivativeAt(BEAM_SEGMENTS[index][nearest.segment], nearest.t);
        const analyticAngle = Math.atan2(dy, dx);
        let delta = Math.abs(head.angle - analyticAngle);
        if (delta > Math.PI / 2) delta = Math.PI - delta; // unoriented lines
        expect(delta).toBeLessThan((2 * Math.PI) / 180);
      }
    }
  });

  it('keeps the head-to-tail direction on the curve (trail bends with it)', () => {
    // First tail particle sits one gap behind the head; its chord must still
    // point along the local tangent, and the whole tail must sit on the path.
    const gap = COMET_TAIL_UNITS / COMET_TAIL_DOTS;
    for (const { index } of ACTIVE_TRAILS) {
      const lut = getBeamLut(index);
      for (let k = 4; k < 40; k += 4) {
        const headDistance = (k / 40) * lut.length;
        const head = pointAtLength(lut, headDistance);
        const next = pointAtLength(lut, headDistance - gap);
        const chord = Math.atan2(next.y - head.y, next.x - head.x);
        let delta = Math.abs(chord - head.angle);
        if (delta > Math.PI / 2) delta = Math.PI - delta;
        expect(delta).toBeLessThan((3 * Math.PI) / 180);

        for (let j = 1; j <= COMET_TAIL_DOTS; j += 1) {
          const u = (j - 0.5) / COMET_TAIL_DOTS;
          const dot = pointAtLength(lut, headDistance - u * COMET_TAIL_UNITS);
          expect(analyticDistance(BEAM_SEGMENTS[index], dot.x, dot.y)).toBeLessThan(0.05);
        }
      }
    }
  });

  it('starts and ends every comet cycle off-screen so recycling is invisible', () => {
    // The slice mapping always keeps the visible user-space rect inside the
    // viewBox, so a beam that begins above y=0 and ends below y=316 can
    // only loop (progress 1 → 0) while fully off-screen, at any aspect.
    for (const { index } of ACTIVE_TRAILS) {
      const [first, last] = BEAM_SEGMENTS[index];
      expect(first.p0[1]).toBeLessThan(0);
      expect(last.p3[1]).toBeGreaterThan(BEAM_VIEWBOX.height);
    }
  });

  it('maps slice scaling for portrait, landscape and ultrawide viewports', () => {
    // preserveAspectRatio="xMidYMid slice" scales by max(w/vbW, h/vbH) —
    // the same factor the SVG applies to guidelines and comets alike.
    expect(sliceScale(1920, 1080)).toBeCloseTo(1080 / 316, 6);
    expect(sliceScale(390, 844)).toBeCloseTo(844 / 316, 6);
    expect(sliceScale(3440, 1440)).toBeCloseTo(3440 / 696, 6);
    for (const [w, h] of [[1920, 1080], [390, 844], [820, 1180], [3440, 1440]]) {
      expect(sliceScale(w, h) * BEAM_VIEWBOX.width).toBeGreaterThanOrEqual(w - 1e-9);
      expect(sliceScale(w, h) * BEAM_VIEWBOX.height).toBeGreaterThanOrEqual(h - 1e-9);
    }
  });

  it('drives comet phase from elapsed time with the legacy staggered delays', () => {
    // Negative delay = already in flight at mount (progress = |delay|/dur).
    expect(cometProgress(0, 13, -2)).toBeCloseTo(2 / 13, 10);
    expect(cometProgress(0, 11, -1)).toBeCloseTo(1 / 11, 10);

    // Linear in elapsed time (constant arc-length speed) and periodic.
    const p1 = cometProgress(3, 13, -2);
    const p2 = cometProgress(6, 13, -2);
    expect(p2 - p1).toBeCloseTo(3 / 13, 10);
    expect(cometProgress(13, 13, -2)).toBeCloseTo(cometProgress(0, 13, -2), 10);

    // Every configured comet starts visible (fade-in already passed).
    for (const comet of ACTIVE_TRAILS) {
      const dur = Number.parseFloat(comet.dur);
      const delay = Number.parseFloat(comet.delay);
      const start = cometProgress(0, dur, delay);
      expect(start).toBeGreaterThan(0.08);
      expect(start).toBeLessThan(1);
      expect(cometEnvelope(start)).toBe(1);
      expect(beamJitter(comet.index)).toBeGreaterThanOrEqual(0.6);
      expect(beamJitter(comet.index)).toBeLessThanOrEqual(0.94);
    }
  });

  it('fades comets in and out with a continuous, zero-valued recycle seam', () => {
    expect(cometEnvelope(0)).toBe(0);
    expect(cometEnvelope(1)).toBe(0);
    expect(cometEnvelope(-0.5)).toBe(0);
    expect(cometEnvelope(0.5)).toBe(1);
    expect(cometEnvelope(0.04)).toBeCloseTo(0.5, 10);
    expect(cometEnvelope(0.96)).toBeCloseTo(0.5, 10);

    // The seam: opacity just before the loop restarts matches opacity just
    // after it (both ~0), so recycling produces no visible pop.
    const before = cometEnvelope(0.9999);
    const after = cometEnvelope(0.0001);
    expect(before).toBeLessThan(0.01);
    expect(after).toBeLessThan(0.01);
    expect(Math.abs(before - after)).toBeLessThan(0.001);
  });
});

describe('comet markup rides the visible guidelines', () => {
  const html = renderToStaticMarkup(React.createElement(BackgroundBeams));

  const attr = (attrs, name) => (attrs.match(new RegExp(`${name}="([^"]*)"`)) || [])[1];

  const roots = [...html.matchAll(/<g class="background-beams__comet"([^>]*)>/g)].map((m) => ({
    beam: Number(attr(m[1], 'data-beam')),
    ci: Number(attr(m[1], 'data-comet-root')),
    style: attr(m[1], 'style') || '',
  }));

  const pieces = [...html.matchAll(/<(circle|ellipse)\b([^>]*)>/g)].map((m) => ({
    tag: m[1],
    attrs: m[2],
  }));

  it('renders one comet per active trail, bound to a guideline the mesh draws', () => {
    expect(roots).toHaveLength(ACTIVE_TRAILS.length);

    const meshPaths = [...html.matchAll(/<path d="([^"]*)" stroke="url\(#beams-mesh-grad\)"/g)].map((m) => m[1]);
    expect(meshPaths).toHaveLength(BEAM_COUNT);

    roots.forEach((root, i) => {
      expect(root.beam).toBe(ACTIVE_TRAILS[i].index);
      expect(root.ci).toBe(i);
      // Its guideline is rendered as a visible mesh stroke from the same data.
      expect(meshPaths[root.beam]).toBe(BEAM_PATHS[root.beam]);
      // Root carries the glow grade and the mount-phase envelope opacity.
      expect(root.style).toContain('--comet-c1:');
      expect(root.style).toContain('--comet-c2:');
      const opacity = Number((root.style.match(/opacity:([\d.]+)/) || [])[1]);
      const comet = ACTIVE_TRAILS[i];
      const expected =
        cometEnvelope(cometProgress(0, Number.parseFloat(comet.dur), Number.parseFloat(comet.delay))) *
        beamJitter(comet.index);
      expect(opacity).toBeCloseTo(Number(expected.toFixed(3)), 3);
    });
  });

  it('places every server-rendered comet particle on its assigned guideline', () => {
    const cometPieces = pieces.filter((p) => attr(p.attrs, 'data-comet') !== undefined);
    expect(cometPieces).toHaveLength(ACTIVE_TRAILS.length * (COMET_TAIL_DOTS + 3));

    for (const piece of cometPieces) {
      const ci = Number(attr(piece.attrs, 'data-comet'));
      const beam = roots[ci].beam;
      const transform = attr(piece.attrs, 'transform');
      const match = transform && transform.match(/translate\(([-\d.]+) ([-\d.]+)\)/);
      expect(match).toBeTruthy();
      const x = Number(match[1]);
      const y = Number(match[2]);
      const lut = getBeamLut(beam);
      // On the assigned beam's curve (chord polyline == the curve within
      // hundredths of a user unit) — never drifting across the background.
      expect(polylineDistance(lut, x, y)).toBeLessThan(0.05);
      expect(analyticDistance(BEAM_SEGMENTS[beam], x, y)).toBeLessThan(0.1);
    }
  });

  it('orients the head ellipse along its path tangent in the initial frame', () => {
    for (const piece of pieces.filter((p) => p.tag === 'ellipse')) {
      const ci = Number(attr(piece.attrs, 'data-comet'));
      const beam = roots[ci].beam;
      const match = attr(piece.attrs, 'transform').match(/translate\(([-\d.]+) ([-\d.]+)\) rotate\(([-\d.]+)\)/);
      expect(match).toBeTruthy();
      const [, xs, ys, deg] = match;
      // The rotation must match the tangent of the curve at the head's
      // rendered position.
      const nearest = analyticNearest(BEAM_SEGMENTS[beam], Number(xs), Number(ys));
      expect(nearest.dist).toBeLessThan(0.1);
      const [dx, dy] = derivativeAt(BEAM_SEGMENTS[beam][nearest.segment], nearest.t);
      let delta = Math.abs(((Number(deg) * Math.PI) / 180) - Math.atan2(dy, dx));
      if (delta > Math.PI / 2) delta = Math.PI - delta;
      expect(delta).toBeLessThan((2 * Math.PI) / 180);
    }
  });
});
