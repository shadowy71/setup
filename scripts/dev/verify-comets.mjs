/**
 * Browser verification for the path-bound background comets (development
 * tool). Drives the real signed-in home page in the sandbox Chromium and
 * checks, against the browser's own `getPointAtLength()` evaluation of the
 * guideline paths, that:
 *
 *   - every visible comet head sits on its assigned guideline (≤0.15 user
 *     units) and the comet body follows the local tangent (≤3°),
 *   - no frame step shows a teleportation jump — across hydration, resize,
 *     scroll and recycle seams,
 *   - the layer stays `pointer-events: none` behind interactive content,
 *   - `prefers-reduced-motion` hides the comets and shows the frozen trails.
 *
 * Prerequisites: `npm run perf:serve` (fixture backend on :3111) and a dev
 * server with the harness env (`.env.local`, `NEXT_PUBLIC_LOCAL_PREVIEW=1`)
 * on :3000, then:
 *
 *   node scripts/dev/verify-comets.mjs
 *
 * Screenshots land in `verification/`.
 */
import { launchBrowser } from './browser.mjs';
import { mkdirSync } from 'node:fs';

const BASE = process.env.VERIFY_BASE || 'http://localhost:3000';
const OUT = 'verification';
mkdirSync(OUT, { recursive: true });

const results = [];
const record = (name, ok, detail) => {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
};

// In-page: sample every comet head's viewport position + root opacity on
// every animation frame from before hydration onward, so hydration jumps and
// recycle teleports are both observable.
const SAMPLER = () => {
  window.__cometSamples = [];
  window.__cometRecord = true; // record from before hydration onward
  const tick = () => {
    if (window.__cometRecord) {
      const roots = document.querySelectorAll('[data-comet-root]');
      const t = performance.now();
      roots.forEach((root) => {
        const core = root.querySelector('.background-beams__comet-core');
        if (!core) return;
        const r = core.getBoundingClientRect();
        window.__cometSamples.push({
          t,
          ci: Number(root.dataset.cometRoot),
          beam: Number(root.dataset.beam),
          x: r.left + r.width / 2,
          y: r.top + r.height / 2,
          transform: core.getAttribute('transform'),
          opacity: Number(getComputedStyle(root).opacity),
        });
      });
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};

// In-page: for one comet, convert its head to SVG user space, then measure
// the distance to the browser's own getPointAtLength() evaluation of the
// assigned guideline (independent bezier math), plus the tangent deviation
// between the head→first-tail-dot chord and the path tangent.
const ALIGN = (ci) => {
  const roots = [...document.querySelectorAll('[data-comet-root]')];
  const root = roots.find((r) => Number(r.dataset.cometRoot) === ci);
  if (!root) return { ci, error: 'no root' };
  const svg = root.ownerSVGElement;
  const path = svg.querySelectorAll('.background-beams__mesh path')[Number(root.dataset.beam)];
  const core = root.querySelector('.background-beams__comet-core');
  const svgM = svg.getScreenCTM();
  const inv = svgM.inverse();
  const rect = core.getBoundingClientRect();
  const ctm = core.getScreenCTM();
  const p = new DOMPoint(rect.left + rect.width / 2, rect.top + rect.height / 2).matrixTransform(inv);

  const L = path.getTotalLength();
  let best = { d: Infinity, len: 0 };
  const N = 1500;
  for (let k = 0; k <= N; k += 1) {
    const len = (k / N) * L;
    const q = path.getPointAtLength(len);
    const dist = Math.hypot(q.x - p.x, q.y - p.y);
    if (dist < best.d) best = { d: dist, len };
  }
  // Refine within the bracketing sample interval (ternary search on arc
  // length) so the reported distance is to the curve, not to a sample point.
  const step = L / N;
  let lo = Math.max(0, best.len - step);
  let hi = Math.min(L, best.len + step);
  for (let i = 0; i < 50; i += 1) {
    const m1 = lo + (hi - lo) / 3;
    const m2 = hi - (hi - lo) / 3;
    const q1 = path.getPointAtLength(m1);
    const q2 = path.getPointAtLength(m2);
    const d1 = Math.hypot(q1.x - p.x, q1.y - p.y);
    const d2 = Math.hypot(q2.x - p.x, q2.y - p.y);
    if (d1 < d2) hi = m2;
    else lo = m1;
  }
  best.len = (lo + hi) / 2;
  const qf = path.getPointAtLength(best.len);
  best.d = Math.hypot(qf.x - p.x, qf.y - p.y);
  // Tangent at the nearest length from the browser's own curve.
  const e = 1.5;
  const a = path.getPointAtLength(Math.max(0, best.len - e));
  const b = path.getPointAtLength(Math.min(L, best.len + e));
  const tangent = Math.atan2(b.y - a.y, b.x - a.x);

  // Head → first tail dot chord (orientation of the visible comet body).
  const dot1 = [...root.querySelectorAll('[data-dot]')].sort(
    (x, y) => Number(x.dataset.dot) - Number(y.dataset.dot),
  )[0];
  const d1r = dot1.getBoundingClientRect();
  const d1 = new DOMPoint(d1r.left + d1r.width / 2, d1r.top + d1r.height / 2).matrixTransform(inv);
  const chord = Math.atan2(p.y - d1.y, p.x - d1.x);
  let delta = Math.abs(chord - tangent);
  if (delta > Math.PI / 2) delta = Math.PI - delta;

  return {
    ci,
    dist: best.d,
    chordDeg: (delta * 180) / Math.PI,
    onScreen:
      rect.left > -20 && rect.top > -20 && rect.left < innerWidth + 20 && rect.top < innerHeight + 20,
    opacity: Number(getComputedStyle(root).opacity),
    hasCTM: !!ctm,
  };
};

const ALIGN_ALL = () => {
  const roots = [...document.querySelectorAll('[data-comet-root]')];
  return roots.map((r) => window.__align(Number(r.dataset.cometRoot)));
};

const pageErrors = [];

/** Best-effort screenshot: software rendering can stall a capture, which
 *  must not fail the geometric checks. */
async function shot(page, name) {
  try {
    await page.screenshot({ path: `${OUT}/${name}`, timeout: 60000 });
  } catch (error) {
    console.warn(`screenshot ${name} skipped: ${error.message.split('\n')[0]}`);
  }
}

async function phase(page, label) {
  await page.waitForTimeout(700);
  const deadline = Date.now() + 12000;
  let ready = false;
  while (Date.now() < deadline) {
    ready = await page.evaluate(() =>
      [...document.querySelectorAll('[data-comet-root]')].some((root) => {
        const core = root.querySelector('.background-beams__comet-core');
        if (!core) return false;
        const r = core.getBoundingClientRect();
        return (
          r.left > -20 &&
          r.top > -20 &&
          r.left < innerWidth + 20 &&
          r.top < innerHeight + 20 &&
          Number(getComputedStyle(root).opacity) > 0.2
        );
      }),
    );
    if (ready) break;
    await page.waitForTimeout(250);
  }
  const align = await page.evaluate(() => window.__alignAll());
  const visible = align.filter((a) => a.onScreen && a.opacity > 0.2 && !a.error);
  const maxDist = Math.max(0, ...visible.map((a) => a.dist));
  const maxChord = Math.max(0, ...visible.map((a) => a.chordDeg));
  record(
    `${label}: comet heads sit on their guideline (browser getPointAtLength ground truth)`,
    visible.length > 0 && maxDist < 0.15,
    `${visible.length} visible comets, max deviation ${maxDist.toFixed(4)} user units`,
  );
  record(
    `${label}: comet body aligns with the local path tangent`,
    visible.length > 0 && maxChord < 3,
    `max chord-vs-tangent ${maxChord.toFixed(2)}°`,
  );
}

/** Max per-frame step per comet; a teleport (hydration jump, recycle pop)
 *  shows up as a step far beyond the app's dt cap allows. When
 *  `requireMotion` is set, also verifies that comets genuinely advance via
 *  CometField's rAF loop (not frozen). */
function checkSteps(samples, label, minSteps, requireMotion = true) {
  const byCi = new Map();
  for (const s of samples) {
    if (!byCi.has(s.ci)) byCi.set(s.ci, []);
    byCi.get(s.ci).push(s);
  }
  let worst = { step: 0, ci: -1 };
  let maxTravel = 0;
  let changedTransforms = 0;
  let tracked = 0;
  for (const [ci, arr] of byCi) {
    let travel = 0;
    for (let i = 1; i < arr.length; i += 1) {
      const prev = arr[i - 1];
      const cur = arr[i];
      if (cur.transform !== prev.transform) changedTransforms += 1;
      if (Math.min(prev.opacity, cur.opacity) < 0.05) continue; // recycle seam
      const step = Math.hypot(cur.x - prev.x, cur.y - prev.y);
      tracked += 1;
      travel += step;
      if (step > worst.step) worst = { step, ci };
    }
    if (travel > maxTravel) maxTravel = travel;
  }
  // The app caps its elapsed-time advance at 0.05 s per frame, so even the
  // fastest comet moves < ~100px in one recorded step; anything above 250px
  // is a jump (hydration mismatch, recycle pop, off-path teleport).
  record(
    `${label}: no teleportation`,
    tracked >= minSteps && worst.step < 250,
    `${tracked} frame steps, worst ${worst.step.toFixed(1)}px (comet ${worst.ci})`,
  );
  if (requireMotion) {
    record(
      `${label}: comets advance along paths`,
      changedTransforms > 0 && maxTravel > 20,
      `${changedTransforms} transform updates, max travel ${maxTravel.toFixed(1)}px`,
    );
  }
}

async function continuity(page, label, ms) {
  await page.evaluate(() => {
    window.__cometSamples = [];
    window.__cometRecord = true;
  });
  await page.waitForTimeout(ms);
  const deadline = Date.now() + 8000;
  let samples = [];
  do {
    samples = await page.evaluate(() => window.__cometSamples);
    if (samples.length >= 60) break;
    await page.waitForTimeout(250);
  } while (Date.now() < deadline);
  await page.evaluate(() => {
    window.__cometRecord = false;
  });
  checkSteps(samples, `${label} across ${Math.round(ms)}ms`, 30);
  return samples;
}

const browser = await launchBrowser();
try {
  // ---------- desktop ----------
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on('pageerror', (err) => pageErrors.push(String(err)));
  await page.addInitScript(SAMPLER);
  await page.addInitScript(`window.__align = ${ALIGN.toString()}; window.__alignAll = ${ALIGN_ALL.toString()};`);
  await page.goto(`${BASE}/api/dev/session?as=student`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForURL('**/home**', { timeout: 90000 });
  await page.waitForSelector('[data-comet-root]', { state: 'attached', timeout: 30000 });
  await page.waitForTimeout(2500);

  const meta = await page.evaluate(() => {
    const beams = document.querySelector('.background-beams');
    const cs = getComputedStyle(beams);
    const svg = document.querySelector('.background-beams__svg');
    return {
      pointerEvents: cs.pointerEvents,
      zIndex: cs.zIndex,
      position: cs.position,
      cometCount: document.querySelectorAll('[data-comet-root]').length,
      meshCount: document.querySelectorAll('.background-beams__mesh path').length,
      driftAnimation: getComputedStyle(svg).animationName,
      cometDisplay: getComputedStyle(document.querySelector('.background-beams__comets')).display,
      foregroundHit: (() => {
        const el = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
        return el ? el.tagName + '.' + (el.className?.baseVal ?? el.className ?? '') : 'none';
      })(),
      beamsContainsHit: (() => {
        const el = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
        return el ? !!el.closest('.background-beams') : false;
      })(),
    };
  });
  record('layer sits behind content and never intercepts pointer events',
    meta.pointerEvents === 'none' && meta.position === 'fixed' && meta.zIndex === '0' && !meta.beamsContainsHit,
    `pointer-events:${meta.pointerEvents} z:${meta.zIndex} center-hit:${meta.foregroundHit}`);
  record('15 comets bound to 48 mesh guidelines, drift animation intact',
    meta.cometCount === 15 && meta.meshCount === 48 && meta.driftAnimation === 'background-beams-drift',
    `comets:${meta.cometCount} mesh:${meta.meshCount} drift:${meta.driftAnimation} comet-display:${meta.cometDisplay}`);

  // Frames recorded from before hydration through the first seconds of
  // motion: catches any jump when React takes over the SSR positions.
  const hydrationSamples = await page.evaluate(() => {
    const s = window.__cometSamples;
    window.__cometSamples = [];
    return s;
  });
  checkSteps(hydrationSamples, 'load → hydration → first seconds', 30, false);

  await phase(page, 'desktop 1920×1080');
  await continuity(page, 'desktop 1920×1080', 4000);
  await shot(page, 'comet-home-desktop.png');

  // ---------- resize & scroll mid-flight ----------
  await page.setViewportSize({ width: 1280, height: 720 });
  await phase(page, 'after resize to 1280×720');
  await page.evaluate(() => window.scrollTo(0, 500));
  await phase(page, 'after scrolling 500px');
  await page.evaluate(() => window.scrollTo(0, 0));

  await page.setViewportSize({ width: 390, height: 844 });
  await phase(page, 'mobile 390×844');
  await continuity(page, 'mobile 390×844', 3000);
  await shot(page, 'comet-home-mobile.png');
  await page.close();

  // ---------- timetable route parks comet motion ----------
  const ttPage = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  ttPage.on('pageerror', (err) => pageErrors.push(String(err)));
  await ttPage.addInitScript(SAMPLER);
  await ttPage.goto(`${BASE}/api/dev/session?as=student`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await ttPage.waitForURL('**/home**', { timeout: 90000 });
  await ttPage.goto(`${BASE}/timetable`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await ttPage.waitForSelector('.tt-shell', { state: 'attached', timeout: 30000 });
  await ttPage.waitForTimeout(500);
  const ttBefore = await ttPage.evaluate(() => ({
    display: getComputedStyle(document.querySelector('.background-beams__comets')).display,
    transforms: [...document.querySelectorAll('.background-beams__comet-core')].map((el) => el.getAttribute('transform')),
  }));
  await ttPage.waitForTimeout(1000);
  const ttAfter = await ttPage.evaluate(() =>
    [...document.querySelectorAll('.background-beams__comet-core')].map((el) => el.getAttribute('transform')),
  );
  const ttParked = ttBefore.display === 'none' && ttBefore.transforms.every((t, i) => t === ttAfter[i]);
  record('timetable route hides comets and parks the rAF loop',
    ttParked,
    `display:${ttBefore.display} transforms-changed:${ttBefore.transforms.filter((t, i) => t !== ttAfter[i]).length}`);
  await ttPage.locator('a[href="/home"]').first().click();
  await ttPage.waitForURL('**/home**', { timeout: 60000 });
  await ttPage.waitForTimeout(1500);
  await continuity(ttPage, 'resumed after leaving timetable', 3500);
  await ttPage.close();

  // ---------- reduced motion ----------
  const rmPage = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
  });
  rmPage.on('pageerror', (err) => pageErrors.push(String(err)));
  await rmPage.goto(`${BASE}/api/dev/session?as=student`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await rmPage.waitForURL('**/home**', { timeout: 90000 });
  await rmPage.waitForSelector('.background-beams__trails', { state: 'attached', timeout: 30000 });
  await rmPage.waitForTimeout(800);
  const rm = await rmPage.evaluate(() => ({
    comets: getComputedStyle(document.querySelector('.background-beams__comets')).display,
    trails: getComputedStyle(document.querySelector('.background-beams__trails')).display,
  }));
  record('prefers-reduced-motion hides comets and shows the frozen trails',
    rm.comets === 'none' && rm.trails !== 'none',
    `comets:${rm.comets} trails:${rm.trails}`);
  await rmPage.close();
} finally {
  await browser.close();
}

if (pageErrors.length) {
  record('no uncaught page errors', false, pageErrors.join(' | '));
} else {
  record('no uncaught page errors', true, '');
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
