/**
 * Shared geometry for the homepage's cosmic beam layer.
 *
 * The white guidelines and the comets that ride them are drawn from one
 * source of truth here, so the two can never disagree:
 *
 *   - `BEAM_PATHS` is the exact `d` string of every guideline (the legacy
 *     control points, unchanged), rendered as the thin white mesh strokes.
 *   - `getBeamLut()` builds a cached arc-length table straight from the same
 *     cubic segments, and `pointAtLength()` walks it to place a comet head on
 *     the curve and read the local tangent for its orientation.
 *
 * Everything is expressed in the SVG's user units (`viewBox 0 0 696 316`,
 * `preserveAspectRatio="xMidYMid slice"`). Because comets live in the same
 * coordinate system as the paths they follow, the viewBox transform that maps
 * the guidelines onto the screen maps the comets identically — resizing,
 * aspect-ratio changes and device pixel ratio are handled by the SVG itself
 * and no per-frame layout measurement is ever needed.
 *
 * Pure math only: no DOM access, so the geometry is unit-testable in Node.
 */

/** Number of guideline paths in the mesh. */
export const BEAM_COUNT = 48;

/** The SVG viewBox the guidelines and comets are authored in. */
export const BEAM_VIEWBOX = { width: 696, height: 316 };

/** Comet tail length in user units (≈26vmin on a 1080p desktop). */
export const COMET_TAIL_UNITS = 84;

/** Number of fading particles behind each comet head. */
export const COMET_TAIL_DOTS = 12;

/** Fraction of a comet's cycle spent fading in / out (entry and exit). */
export const COMET_FADE_IN = 0.08;
export const COMET_FADE_OUT = 0.08;

/**
 * The two cubic segments of every guideline, with the exact control points
 * the mesh has always used: each beam starts off the north-west corner,
 * sweeps south-east in a smooth S, and ends beyond the south-east corner.
 */
export function buildBeamSegments() {
  return Array.from({ length: BEAM_COUNT }, (_, index) => {
    const x0 = -380 + index * 12;
    const y0 = -189 - index * 6;
    return [
      {
        p0: [x0, y0],
        p1: [x0, y0],
        p2: [x0 + 68, y0 + 405],
        p3: [x0 + 532, y0 + 532],
      },
      {
        p0: [x0 + 532, y0 + 532],
        p1: [x0 + 996, y0 + 659],
        p2: [x0 + 1064, y0 + 1064],
        p3: [x0 + 1064, y0 + 1064],
      },
    ];
  });
}

export const BEAM_SEGMENTS = buildBeamSegments();

/** Serialize beam segments to the legacy path `d` string, byte for byte. */
export function beamPathD(segments) {
  const [first, ...rest] = segments;
  let d = `M${first.p0[0]} ${first.p0[1]}`;
  for (const { p1, p2, p3 } of [first, ...rest]) {
    d += `C${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]} ${p3[0]} ${p3[1]}`;
  }
  return d;
}

/** The guideline `d` strings, index-aligned with BEAM_SEGMENTS. */
export const BEAM_PATHS = BEAM_SEGMENTS.map(beamPathD);

/** Point on a cubic Bézier at parameter t ∈ [0, 1]. */
export function cubicAt({ p0, p1, p2, p3 }, t) {
  const mt = 1 - t;
  const a = mt * mt * mt;
  const b = 3 * mt * mt * t;
  const c = 3 * mt * t * t;
  const e = t * t * t;
  return [
    a * p0[0] + b * p1[0] + c * p2[0] + e * p3[0],
    a * p0[1] + b * p1[1] + c * p2[1] + e * p3[1],
  ];
}

/** Derivative (tangent direction) of a cubic Bézier at parameter t. */
export function derivativeAt({ p0, p1, p2, p3 }, t) {
  const mt = 1 - t;
  const a = 3 * mt * mt;
  const b = 6 * mt * t;
  const c = 3 * t * t;
  return [
    a * (p1[0] - p0[0]) + b * (p2[0] - p1[0]) + c * (p3[0] - p2[0]),
    a * (p1[1] - p0[1]) + b * (p2[1] - p1[1]) + c * (p3[1] - p2[1]),
  ];
}

const SAMPLES_PER_SEGMENT = 128;
const lutCache = new Map();

/**
 * Arc-length lookup table for a beam: sampled points plus cumulative chord
 * lengths. Chord interpolation between 64 samples per segment stays well
 * under a hundredth of a user unit from the true curve, far below one pixel
 * at any viewport scale.
 */
function buildLut(segments) {
  const xs = [];
  const ys = [];
  for (const segment of segments) {
    const start = xs.length === 0 ? 0 : 1; // segments share their junction
    for (let i = start; i <= SAMPLES_PER_SEGMENT; i += 1) {
      const [x, y] = cubicAt(segment, i / SAMPLES_PER_SEGMENT);
      xs.push(x);
      ys.push(y);
    }
  }
  const cum = [0];
  for (let i = 1; i < xs.length; i += 1) {
    cum.push(cum[i - 1] + Math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1]));
  }
  return { xs, ys, cum, length: cum[cum.length - 1] };
}

/** Cached LUT for beam `index` (built once per beam per page load). */
export function getBeamLut(index) {
  let lut = lutCache.get(index);
  if (!lut) {
    if (!Number.isInteger(index) || index < 0 || index >= BEAM_COUNT) {
      throw new RangeError(`beam index out of range: ${index}`);
    }
    lut = buildLut(BEAM_SEGMENTS[index]);
    lutCache.set(index, lut);
  }
  return lut;
}

/**
 * Position (and local tangent angle, radians) at arc length `distance` along
 * a beam LUT. Distances outside the path clamp to its endpoints, so a comet
 * tail that overruns the start/end simply piles up off-screen instead of
 * wrapping or teleporting.
 */
export function pointAtLength(lut, distance) {
  const d = Math.min(Math.max(distance, 0), lut.length);
  let lo = 0;
  let hi = lut.cum.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (lut.cum[mid] <= d) lo = mid;
    else hi = mid - 1;
  }
  const i = Math.min(lo, lut.cum.length - 2);
  const segLen = lut.cum[i + 1] - lut.cum[i];
  const u = segLen > 0 ? (d - lut.cum[i]) / segLen : 0;
  const dx = lut.xs[i + 1] - lut.xs[i];
  const dy = lut.ys[i + 1] - lut.ys[i];
  return {
    x: lut.xs[i] + dx * u,
    y: lut.ys[i] + dy * u,
    angle: Math.atan2(dy, dx),
  };
}

/**
 * Progress (0 ≤ p < 1) of a comet through its cycle. Driven by elapsed
 * seconds, not frame counts, so speed is identical across refresh rates and
 * independent of frame drops. A negative delay (the legacy "already in
 * flight at mount" timings) shifts the starting phase forward.
 */
export function cometProgress(elapsedSeconds, durationSeconds, delaySeconds) {
  const duration = Math.max(durationSeconds, 0.001);
  const t = (elapsedSeconds - delaySeconds) % duration;
  return (t < 0 ? t + duration : t) / duration;
}

/**
 * Entry/exit opacity envelope: fades in over the first COMET_FADE_IN of the
 * cycle and out over the last COMET_FADE_OUT. Both ends of every beam are
 * outside the visible slice, so the recycle seam (progress 1 → 0, where this
 * envelope reaches 0 on both sides) is never seen.
 */
export function cometEnvelope(progress, fadeIn = COMET_FADE_IN, fadeOut = COMET_FADE_OUT) {
  if (progress <= 0 || progress >= 1) return 0;
  const into = Math.min(1, progress / fadeIn);
  const out = Math.min(1, (1 - progress) / fadeOut);
  return Math.min(into, out);
}

/**
 * Scale factor for `preserveAspectRatio="xMidYMid slice"`: user unit → CSS
 * pixels at a given element size. Exposed so tests can pin the responsive
 * mapping the SVG performs implicitly for the comets.
 */
export function sliceScale(width, height) {
  return Math.max(width / BEAM_VIEWBOX.width, height / BEAM_VIEWBOX.height);
}

/** Deterministic per-beam opacity tier (0.60–0.94), unchanged legacy values. */
export function beamJitter(index) {
  return Number((0.6 + ((index * 37) % 35) / 100).toFixed(2));
}

/** Parse a CSS time like "13.5s" to seconds (absolute value). */
export function parseSeconds(value) {
  return Math.abs(Number.parseFloat(value)) || 0;
}
