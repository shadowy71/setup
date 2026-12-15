import { useEffect } from "react";
export const pointer = {
  /** fine pointer + motion allowed */
  enabled: false,
  /** pointer is on the page */
  active: false,
  x: 0,
  y: 0,
  /** smoothed position */
  x2: 0,
  y2: 0,
  /** smoothed velocity, -1..1 */
  vx: 0,
  vy: 0,
  /** smoothed speed, 0..1 */
  speed: 0,
  down: false,
  /** click flourish, decays 1 → 0 */
  pulse: 0,
  mode: "default",
  /** angle of travel in radians (for cursor drawing) */
  angle: 0,
  /** timestamp of the last real movement, ms */
  ts: 0
};
const subs = /* @__PURE__ */ new Set();
let started = false;
let raf = 0;
let lastMove = 0;
let magnets = [];
let tiltEl = null;
let sheenEl = null;
let linkEl = null;
let rescan = 0;
let observer = null;
let media = null;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
function rescanMagnets() {
  if (rescan) return;
  rescan = window.setTimeout(() => {
    rescan = 0;
    magnets = Array.from(document.querySelectorAll("[data-magnet]")).slice(0, 40);
  }, 220);
}
function setMode(target) {
  const el = target instanceof Element ? target : null;
  const mode = el?.closest("[data-cursor='drag']") ? "drag" : el?.closest("a,button,[role='button'],[role='tab'],summary,label") ? "link" : el?.closest("[data-cursor='media'],.cine-outer") ? "media" : el?.closest("h1,h2,h3,.display,.serif-accent") ? "text" : "default";
  pointer.mode = mode;
}
function tick() {
  raf = 0;
  const now = performance.now();
  const dx = pointer.x - pointer.x2;
  const dy = pointer.y - pointer.y2;
  pointer.x2 += dx * 0.18;
  pointer.y2 += dy * 0.18;
  const vx = clamp(dx / 26, -1, 1);
  const vy = clamp(dy / 26, -1, 1);
  pointer.vx += (vx - pointer.vx) * 0.22;
  pointer.vy += (vy - pointer.vy) * 0.22;
  const speed = clamp(Math.hypot(pointer.vx, pointer.vy), 0, 1);
  pointer.speed += (speed - pointer.speed) * 0.2;
  if (Math.hypot(pointer.vx, pointer.vy) > 0.02) {
    pointer.angle = Math.atan2(pointer.vy, pointer.vx);
  }
  if (pointer.pulse > 0) pointer.pulse = Math.max(0, pointer.pulse - 0.045);
  // Collect geometry before any writes: alternating reads and writes across
  // magnets forced repeated synchronous layouts on pointer movement.
  const tiltRect = tiltEl?.getBoundingClientRect();
  const linkRect = linkEl?.getBoundingClientRect();
  const sheenRect = sheenEl?.getBoundingClientRect();
  const magnetRects = magnets.map((el) => [el, el.getBoundingClientRect()]);
  if (tiltEl) {
    const r = tiltRect;
    if (r.width > 0 && r.height > 0) {
      const tx = clamp((pointer.x2 - (r.left + r.width / 2)) / (r.width / 2) || 0, -1, 1);
      const ty = clamp((pointer.y2 - (r.top + r.height / 2)) / (r.height / 2) || 0, -1, 1);
      const d = clamp(Math.hypot(tx, ty) / Math.SQRT2, 0, 1);
      const st = tiltEl.style;
      st.setProperty("--tx", tx.toFixed(4));
      st.setProperty("--ty", ty.toFixed(4));
      st.setProperty("--td", d.toFixed(4));
      st.setProperty("--sxp", `${clamp((pointer.x2 - r.left) / r.width * 100, 0, 100).toFixed(2)}%`);
      st.setProperty("--syp", `${clamp((pointer.y2 - r.top) / r.height * 100, 0, 100).toFixed(2)}%`);
    }
  }
  if (linkEl) {
    const r = linkRect;
    if (r.width > 0) {
      linkEl.style.setProperty("--ux", `${clamp((pointer.x2 - r.left) / r.width * 100, 0, 100).toFixed(2)}%`);
    }
  }
  if (sheenEl) {
    const r = sheenRect;
    if (r.width > 0 && r.height > 0) {
      sheenEl.style.setProperty("--shx", clamp((pointer.x2 - (r.left + r.width / 2)) / (r.width / 2) || 0, -1.2, 1.2).toFixed(3));
      sheenEl.style.setProperty("--shy", clamp((pointer.y2 - (r.top + r.height / 2)) / (r.height / 2) || 0, -1.2, 1.2).toFixed(3));
    }
  }
  for (const [el, r] of magnetRects) {
    const reach = Number(el.dataset.magnet) || 90;
    if (r.width === 0) continue;
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const ox = pointer.x2 - cx;
    const oy = pointer.y2 - cy;
    const dist = Math.hypot(ox, oy) - Math.max(r.width, r.height) * 0.32;
    if (dist > reach) {
      if (el.style.getPropertyValue("--mgx")) {
        el.style.setProperty("--mgx", "0px");
        el.style.setProperty("--mgy", "0px");
        el.style.setProperty("--mgd", "0");
      }
      continue;
    }
    const f = Math.pow(1 - clamp(dist / reach, 0, 1), 2);
    el.style.setProperty("--mgx", `${(ox * 0.26 * f).toFixed(2)}px`);
    el.style.setProperty("--mgy", `${(oy * 0.26 * f).toFixed(2)}px`);
    el.style.setProperty("--mgd", f.toFixed(3));
    el.style.setProperty("--sxp", `${clamp((pointer.x2 - r.left) / r.width * 100, 0, 100).toFixed(2)}%`);
    el.style.setProperty("--syp", `${clamp((pointer.y2 - r.top) / r.height * 100, 0, 100).toFixed(2)}%`);
  }
  subs.forEach((fn) => fn(now));
  const alive = pointer.active && now - lastMove < 1400;
  if (alive || pointer.pulse > 0.01) raf = requestAnimationFrame(tick);
}
function kick() {
  if (!raf) raf = requestAnimationFrame(tick);
}
function hasFinePointer() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  const any = ["(hover: hover) and (pointer: fine)", "(pointer: fine)", "(any-pointer: fine)", "(any-hover: hover)"];
  return any.some((q) => window.matchMedia(q).matches);
}
export function startPointerEngine() {
  if (started || typeof window === "undefined") return () => {
  };
  if (!hasFinePointer()) return () => {
  };
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {
  };
  started = true;
  pointer.enabled = true;
  media = window.matchMedia("(prefers-reduced-motion: reduce)");
  pointer.x2 = pointer.x = window.innerWidth * 0.5;
  pointer.y2 = pointer.y = window.innerHeight * 0.42;
  const onMove = (e) => {
    if (!pointer.enabled) return;
    if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
    pointer.active = true;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    lastMove = pointer.ts = performance.now();
    setMode(e.target);
    kick();
  };
  const onOver = (e) => {
    if (!pointer.enabled) return;
    if (e.pointerType === "mouse" || e.pointerType === "pen") {
      pointer.active = true;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      lastMove = pointer.ts = performance.now();
    }
    setMode(e.target);
    const el = e.target instanceof Element ? e.target : null;
    const tilt = el?.closest("[data-tilt]") ?? null;
    const link = el?.closest(".ink-link") ?? null;
    sheenEl = el?.closest("[data-sheen]") ?? null;
    if (tilt !== tiltEl) {
      if (tiltEl) {
        tiltEl.style.setProperty("--tx", "0");
        tiltEl.style.setProperty("--ty", "0");
        tiltEl.style.setProperty("--td", "0");
      }
      tiltEl = tilt;
    }
    linkEl = link;
    kick();
  };
  const onDown = () => {
    if (!pointer.enabled) return;
    pointer.down = true;
    pointer.pulse = 1;
    kick();
  };
  const onUp = () => {
    pointer.down = false;
  };
  const onLeave = () => {
    pointer.active = false;
    pointer.speed = 0;
    if (tiltEl) {
      tiltEl.style.setProperty("--tx", "0");
      tiltEl.style.setProperty("--ty", "0");
      tiltEl.style.setProperty("--td", "0");
    }
    tiltEl = null;
    sheenEl = null;
    linkEl = null;
  };
  const onMotionChange = (e) => {
    pointer.enabled = !e.matches;
    if (e.matches) {
      pointer.active = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }
  };
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerover", onOver, { passive: true });
  window.addEventListener("pointerdown", onDown, { passive: true });
  window.addEventListener("pointerup", onUp, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeave);
  window.addEventListener("blur", onUp);
  media.addEventListener?.("change", onMotionChange);
  rescanMagnets();
  observer = new MutationObserver(rescanMagnets);
  const host = document.querySelector("[data-platform]");
  if (host) observer.observe(host, { childList: true, subtree: true });
  const teardown = () => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerover", onOver);
    window.removeEventListener("pointerdown", onDown);
    window.removeEventListener("pointerup", onUp);
    document.documentElement.removeEventListener("pointerleave", onLeave);
    window.removeEventListener("blur", onUp);
    media?.removeEventListener?.("change", onMotionChange);
    observer?.disconnect();
    observer = null;
    if (rescan) window.clearTimeout(rescan);
    rescan = 0;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    started = false;
    pointer.enabled = false;
    magnets = [];
  };
  return teardown;
}
export function onPointerFrame(fn) {
  subs.add(fn);
  return () => subs.delete(fn);
}
export function usePointerEngine() {
  useEffect(() => {
    const stop = startPointerEngine();
    return stop;
  }, []);
}
