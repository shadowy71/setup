import { useEffect, useRef } from "react";
const entries = /* @__PURE__ */ new Set();
const byEl = /* @__PURE__ */ new WeakMap();
let io = null;
let listening = false;
let ticking = false;
let dirty = true;
let lastTime = 0;
const TAU = 95;
const EPS = 4e-4;
const clamp = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
function progressOf(e, vh) {
  const r = e.el.getBoundingClientRect();
  switch (e.mode) {
    case "sticky": {
      const total = r.height - vh;
      return total > 0 ? clamp(-r.top / total) : 0;
    }
    case "exit":
      return clamp(-r.top / Math.max(1, r.height));
    case "enter":
      return clamp((vh - r.top) / Math.max(1, Math.min(r.height, vh)));
    default:
      return clamp((vh - r.top) / (vh + r.height));
  }
}
function write(e, p) {
  e.current = p;
  e.el.style.setProperty("--p", p.toFixed(4));
  e.cb?.(p);
}
function frame(now) {
  ticking = false;
  const dt = lastTime ? Math.min(64, now - lastTime) : 16;
  lastTime = now;
  if (dirty) {
    dirty = false;
    const vh = window.innerHeight;
    for (const e of entries) if (e.visible || e.flush) e.target = progressOf(e, vh);
  }
  const k = 1 - Math.exp(-dt / TAU);
  let active = false;
  for (const e of entries) {
    if (e.flush) {
      e.flush = false;
      if (e.current !== e.target) write(e, e.target);
      continue;
    }
    if (!e.visible) continue;
    const d = e.target - e.current;
    if (d === 0) continue;
    if (e.current < 0 || !e.smooth || Math.abs(d) < EPS) {
      write(e, e.target);
    } else {
      write(e, e.current + d * k);
      active = true;
    }
  }
  if (active) schedule();
  else lastTime = 0;
}
function schedule() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(frame);
}
function invalidate() {
  dirty = true;
  schedule();
}
function ensureListening() {
  if (listening) return;
  listening = true;
  window.addEventListener("scroll", invalidate, { passive: true });
  window.addEventListener("resize", invalidate, { passive: true });
  io = new IntersectionObserver(
    (records) => {
      for (const rec of records) {
        const e = byEl.get(rec.target);
        if (!e) continue;
        if (e.visible && !rec.isIntersecting) e.flush = true;
        if (!e.visible && rec.isIntersecting) e.current = -1;
        e.visible = rec.isIntersecting;
      }
      invalidate();
    },
    { rootMargin: "30% 0px 30% 0px" }
  );
}
function maybeStop() {
  if (entries.size > 0 || !listening) return;
  listening = false;
  window.removeEventListener("scroll", invalidate);
  window.removeEventListener("resize", invalidate);
  io?.disconnect();
  io = null;
}
export function useScrollProgress(mode, onProgress, options = true) {
  const ref = useRef(null);
  const cbRef = useRef(onProgress);
  useEffect(() => { cbRef.current = onProgress; }, [onProgress]);
  const enabled = typeof options === "boolean" ? options : options.enabled ?? true;
  const smooth = typeof options === "boolean" ? false : options.smooth ?? false;
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    ensureListening();
    const entry = {
      el,
      mode,
      visible: true,
      flush: false,
      target: 0,
      current: -1,
      smooth,
      cb: (p) => cbRef.current?.(p)
    };
    entries.add(entry);
    byEl.set(el, entry);
    io?.observe(el);
    invalidate();
    return () => {
      io?.unobserve(el);
      entries.delete(entry);
      byEl.delete(el);
      el.style.removeProperty("--p");
      maybeStop();
    };
  }, [mode, enabled, smooth]);
  return ref;
}
// The progress indicator belongs to the navigation, not the document root.
// Coalesce scroll events and fully detach when this page unmounts.
export function usePageProgress() {
  const ref = useRef(null);
  useEffect(() => {
    const nav = ref.current;
    if (!nav) return undefined;
    let frame = 0;
    const update = () => {
      frame = 0;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const y = window.scrollY || doc.scrollTop || 0;
      nav.style.setProperty("--pg", (max > 0 ? clamp(y / max) : 0).toFixed(4));
      nav.style.setProperty("--pgHead", clamp(y / Math.max(1, window.innerHeight * 0.6)).toFixed(4));
    };
    const scheduleUpdate = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });
    return () => {
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      if (frame) cancelAnimationFrame(frame);
      nav.style.removeProperty("--pg");
      nav.style.removeProperty("--pgHead");
    };
  }, []);
  return ref;
}
