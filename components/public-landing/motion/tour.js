import { useSyncExternalStore } from "react";
export const TOUR_STOPS = [
  { id: "how", label: "How it works" },
  { id: "academic", label: "Academic life" },
  { id: "community", label: "Community" },
  { id: "marketplace", label: "Marketplace" },
  { id: "utilities", label: "Campus utilities" },
  { id: "start", label: "Get started" }
];
const SPEED = 200;
const MIN_MS = 1500;
const MAX_MS = 9e3;
const DWELL_MS = 900;
const LEAD_IN_MS = 420;
let state = { active: false, index: 0 };
const subscribers = /* @__PURE__ */ new Set();
function emit() {
  for (const fn of subscribers) fn();
}
export function subscribeTour(fn) {
  subscribers.add(fn);
  return () => {
    subscribers.delete(fn);
  };
}
export function getTourState() {
  return state;
}
export function useTourState() {
  return useSyncExternalStore(subscribeTour, getTourState, getTourState);
}
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const easeInOutCubic = (t) => t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
let run = 0;
let raf = 0;
let restoreScrollBehavior = null;
let detach = null;
function setProgress(v) {
  document.documentElement.style.setProperty("--tour", clamp(v, 0, 1).toFixed(4));
}
function teardown() {
  if (raf) {
    cancelAnimationFrame(raf);
    raf = 0;
  }
  detach?.();
  detach = null;
  restoreScrollBehavior?.();
  restoreScrollBehavior = null;
  document.documentElement.removeAttribute("data-tour");
  document.documentElement.style.removeProperty("--tour");
}
export function stopTour() {
  const wasActive = state.active;
  run++;
  teardown();
  if (wasActive) {
    state = { active: false, index: state.index };
    emit();
  }
}
function finishTour() {
  run++;
  teardown();
  state = { active: false, index: TOUR_STOPS.length - 1 };
  emit();
}
function travel(y, duration, token, onProgress) {
  return new Promise((resolve) => {
    if (token !== run) return resolve();
    const from = window.scrollY;
    const delta = y - from;
    let start = 0;
    const step = (now) => {
      if (token !== run) return resolve();
      if (!start) start = now;
      const t = clamp((now - start) / duration, 0, 1);
      window.scrollTo(0, from + delta * easeInOutCubic(t));
      onProgress(t);
      if (t < 1) raf = requestAnimationFrame(step);
      else resolve();
    };
    raf = requestAnimationFrame(step);
  });
}
function wait(ms, token) {
  return new Promise((resolve) => {
    const id = window.setTimeout(resolve, ms);
    if (token !== run) {
      window.clearTimeout(id);
      resolve();
    }
  });
}
export function startTour() {
  if (typeof window === "undefined") return;
  if (state.active) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const stops = TOUR_STOPS.map((s) => ({ ...s, el: document.getElementById(s.id) })).filter(
    (s) => Boolean(s.el)
  );
  if (!stops.length) return;
  if (reduce) {
    stops[0].el.scrollIntoView({ block: "start" });
    return;
  }
  const token = ++run;
  const prev = document.documentElement.style.scrollBehavior;
  document.documentElement.style.scrollBehavior = "auto";
  restoreScrollBehavior = () => {
    document.documentElement.style.scrollBehavior = prev;
  };
  document.documentElement.setAttribute("data-tour", "");
  setProgress(0);
  state = { active: true, index: 0 };
  emit();
  const onWheel = () => stopTour();
  const onTouch = () => stopTour();
  const onKey = (e) => {
    if (e.key === "Shift" || e.key === "Control" || e.key === "Alt" || e.key === "Meta") return;
    stopTour();
  };
  const onHide = () => {
    if (document.hidden) stopTour();
  };
  window.addEventListener("wheel", onWheel, { passive: true });
  window.addEventListener("touchstart", onTouch, { passive: true });
  window.addEventListener("keydown", onKey);
  document.addEventListener("visibilitychange", onHide);
  detach = () => {
    window.removeEventListener("wheel", onWheel);
    window.removeEventListener("touchstart", onTouch);
    window.removeEventListener("keydown", onKey);
    document.removeEventListener("visibilitychange", onHide);
  };
  void (async () => {
    await wait(LEAD_IN_MS, token);
    for (let i = 0; i < stops.length; i++) {
      if (token !== run) return;
      state = { active: true, index: i };
      emit();
      const el = stops[i].el;
      const y = Math.max(0, window.scrollY + el.getBoundingClientRect().top);
      const distance = Math.abs(y - window.scrollY);
      const duration = clamp(distance / SPEED * 1e3, MIN_MS, MAX_MS);
      await travel(y, duration, token, (t) => setProgress((i + t) / stops.length));
      if (token !== run) return;
      history.replaceState(null, "", `#${stops[i].id}`);
      await wait(DWELL_MS, token);
    }
    if (token === run) finishTour();
  })();
}
