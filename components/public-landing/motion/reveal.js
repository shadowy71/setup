import { useEffect, useState } from "react";
let observer = null;
function getObserver() {
  if (observer) return observer;
  observer = new IntersectionObserver(
    (records) => {
      for (const r of records) {
        if (r.isIntersecting) {
          r.target.setAttribute("data-in", "");
          observer?.unobserve(r.target);
        }
      }
    },
    { rootMargin: "0px 0px -12% 0px", threshold: 0.01 }
  );
  return observer;
}
export function useRevealScope(rootSelector = "[data-platform]") {
  useEffect(() => {
    const root = document.querySelector(rootSelector);
    if (!root) return;
    const io = getObserver();
    const selector = "[data-reveal]:not([data-in]), [data-reveal-group]:not([data-in])";
    const scan = (node) => {
      if (!(node instanceof Element)) return;
      if (node.matches(selector)) io.observe(node);
      node.querySelectorAll(selector).forEach((el) => io.observe(el));
    };
    scan(root);
    // Scan only newly inserted subtrees, not the whole page for every update.
    const mo = new MutationObserver((records) => {
      for (const record of records) for (const node of record.addedNodes) scan(node);
    });
    mo.observe(root, { childList: true, subtree: true });
    return () => {
      mo.disconnect();
      io.disconnect();
      observer = null;
    };
  }, [rootSelector]);
}
export function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setReduced(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}
export function useWideViewport() {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return wide;
}
export function useNearViewport(ref, margin = "600px") {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: `${margin} 0px ${margin} 0px` }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin, near]);
  return near;
}
