import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "../motion/reveal";
import { onPointerFrame, pointer } from "../motion/pointer";
const FINE_POINTER = [
  "(hover: hover) and (pointer: fine)",
  "(pointer: fine)",
  "(any-pointer: fine)",
  "(any-hover: hover)"
];
const MAX_LENGTH = 190;
const LIFE = 780;
const FOLLOW_TAU = 16;
const MIN_STEP = 1.2;
const MAX_STEP = 4.5;
const SPEED_TO_PRESSURE = 0.9;
function useAnyMediaQuery(queries) {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const mqs = queries.map((q) => window.matchMedia(q));
    const on = () => setMatches(mqs.some((mq) => mq.matches));
    on();
    mqs.forEach((mq) => mq.addEventListener("change", on));
    return () => mqs.forEach((mq) => mq.removeEventListener("change", on));
  }, []);
  return matches;
}
export function CursorTrail() {
  const canvasRef = useRef(null);
  const fine = useAnyMediaQuery(FINE_POINTER);
  const reduced = usePrefersReducedMotion();
  const enabled = fine && !reduced;
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!enabled || !canvas || !ctx) return;
    const points = [];
    const tip = { x: pointer.x2, y: pointer.y2, seen: false };
    let onDark = false;
    let last = 0;
    let box = null;
    const marks = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    const mark = (x, y, pad = 0) => {
      if (x - pad < marks.x0) marks.x0 = x - pad;
      if (y - pad < marks.y0) marks.y0 = y - pad;
      if (x + pad > marks.x1) marks.x1 = x + pad;
      if (y + pad > marks.y1) marks.y1 = y + pad;
    };
    let nib = 1;
    let lift = 0;
    let press = 0;
    let ring = 0;
    let weight = 0.7;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = "butt";
      ctx.lineJoin = "round";
      box = null;
    };
    resize();
    const clear = () => {
      if (!box) return;
      ctx.clearRect(box[0] - 8, box[1] - 8, box[2] - box[0] + 16, box[3] - box[1] + 16);
      box = null;
    };
    const commit = () => {
      if (marks.x1 >= marks.x0) box = [marks.x0, marks.y0, marks.x1, marks.y1];
      marks.x0 = Infinity;
      marks.y0 = Infinity;
      marks.x1 = -Infinity;
      marks.y1 = -Infinity;
    };
    const draw = (now) => {
      clear();
      const mode = pointer.mode;
      const targetNib = mode === "link" ? 1.45 : mode === "text" ? 1.3 : mode === "drag" ? 0.9 : 1;
      nib += (targetNib - nib) * 0.1;
      lift += ((mode === "media" ? 1 : 0) - lift) * 0.08;
      press += ((pointer.down ? 1 : 0) - press) * 0.16;
      ring += ((mode === "link" || mode === "drag" ? 1 : 0) - ring) * 0.12;
      const targetWeight = 1 - Math.min(1, pointer.speed / SPEED_TO_PRESSURE);
      weight += (targetWeight - weight) * 0.09;
      const n = points.length;
      if (n >= 3) {
        const ink = onDark ? "236,226,208" : "46,40,34";
        const grain = onDark ? "214,168,138" : "150,88,58";
        const softPass = lift > 0.06;
        for (let i = 1; i < n - 1; i++) {
          const a = points[i - 1];
          const b = points[i];
          const c = points[i + 1];
          const u = i / (n - 1);
          const fresh = 1 - Math.min(1, (now - b.t) / LIFE);
          const pressure = 0.34 + 0.66 * weight;
          const taper = Math.pow(u, 0.6) * (0.7 + 0.3 * Math.pow(1 - u * 0.12, 2));
          const alpha = taper * Math.pow(fresh, 0.5) * (0.8 + 0.25 * b.g) * pressure * (lift > 0.06 ? 0.78 : 1);
          if (alpha < 4e-3) continue;
          const width = (0.9 + 2.6 * Math.pow(u, 0.7) * (0.9 + 0.2 * b.g)) * nib * (0.62 + 0.5 * weight) + press * 0.35;
          const mx0 = (a.x + b.x) / 2;
          const my0 = (a.y + b.y) / 2;
          const mx1 = (b.x + c.x) / 2;
          const my1 = (b.y + c.y) / 2;
          ctx.beginPath();
          ctx.moveTo(mx0, my0);
          ctx.quadraticCurveTo(b.x, b.y, mx1, my1);
          if (softPass) {
            ctx.strokeStyle = `rgba(${ink},${(alpha * 0.3 * lift).toFixed(3)})`;
            ctx.lineWidth = width + 2.4 + lift * 2.2;
            ctx.stroke();
          }
          ctx.strokeStyle = `rgba(${ink},${alpha.toFixed(3)})`;
          ctx.lineWidth = width;
          ctx.stroke();
          if (b.g > 0.45) {
            const dx = c.x - a.x;
            const dy = c.y - a.y;
            const len = Math.hypot(dx, dy) || 1;
            const off2 = (b.g - 0.6) * 0.55;
            const ox = -dy / len * off2;
            const oy = dx / len * off2;
            ctx.beginPath();
            ctx.moveTo(mx0 + ox, my0 + oy);
            ctx.quadraticCurveTo(b.x + ox, b.y + oy, mx1 + ox, my1 + oy);
            ctx.strokeStyle = `rgba(${grain},${(alpha * 0.5).toFixed(3)})`;
            ctx.lineWidth = Math.max(0.35, width * 0.35);
            ctx.stroke();
          }
          mark(a.x, a.y, 4);
          mark(c.x, c.y, 4);
        }
      }
      if (pointer.active) {
        const nx = pointer.x;
        const ny = pointer.y;
        const len = 3.1 + ring * 2.2 + press * 1.6;
        const ink = onDark ? "236,226,208" : "46,40,34";
        ctx.strokeStyle = `rgba(${ink},${(0.3 + ring * 0.22 + press * 0.2).toFixed(3)})`;
        ctx.lineWidth = 0.7 + press * 0.5;
        ctx.beginPath();
        ctx.moveTo(nx - len, ny);
        ctx.lineTo(nx + len, ny);
        ctx.moveTo(nx, ny - len);
        ctx.lineTo(nx, ny + len);
        ctx.stroke();
        mark(nx, ny, len + 2);
        if (ring > 0.02 || press > 0.02) {
          const rr = 15 + ring * 5 - press * 4;
          ctx.strokeStyle = `rgba(${ink},${(ring * 0.24 + press * 0.2).toFixed(3)})`;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.arc(nx, ny, rr, 0, Math.PI * 2);
          ctx.stroke();
          mark(nx, ny, rr + 2);
        }
      }
      if (pointer.pulse > 0.01) {
        const p = pointer.pulse;
        const rr = 9 + (1 - p) * 32;
        ctx.strokeStyle = `rgba(150, 96, 74, ${(p * 0.32).toFixed(3)})`;
        ctx.lineWidth = 0.9 * p;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, rr, 0, Math.PI * 2);
        ctx.stroke();
        mark(pointer.x, pointer.y, rr + 3);
        ctx.strokeStyle = `rgba(${onDark ? "236,226,208" : "46,40,34"},${(p * 0.3).toFixed(3)})`;
        for (let i = 0; i < 4; i++) {
          const a = Math.PI / 2 * i + 0.78;
          ctx.beginPath();
          ctx.moveTo(pointer.x + Math.cos(a) * (rr - 4), pointer.y + Math.sin(a) * (rr - 4));
          ctx.lineTo(pointer.x + Math.cos(a) * (rr + 4), pointer.y + Math.sin(a) * (rr + 4));
          ctx.stroke();
        }
        mark(pointer.x, pointer.y, rr + 5);
      }
      commit();
    };
    const frame = (now) => {
      const dt = last ? Math.min(64, now - last) : 16;
      last = now;
      if (!pointer.active) return;
      const target = pointer.x;
      const targetY = pointer.y;
      if (!tip.seen) {
        tip.seen = true;
        tip.x = target;
        tip.y = targetY;
      }
      const k = 1 - Math.exp(-dt / FOLLOW_TAU);
      const dx = target - tip.x;
      const dy = targetY - tip.y;
      tip.x += dx * k;
      tip.y += dy * k;
      const el = document.elementFromPoint(tip.x, tip.y);
      onDark = !!el?.closest?.("[data-nav-dark], [data-trail-dark]");
      const head = points[points.length - 1];
      if (!head) {
        points.push({ x: tip.x, y: tip.y, t: now, g: Math.random() });
      } else {
        const dist = Math.hypot(tip.x - head.x, tip.y - head.y);
        if (dist >= MIN_STEP) {
          const steps = Math.min(24, Math.ceil(dist / MAX_STEP));
          let g = head.g;
          for (let i = 1; i <= steps; i++) {
            const f = i / steps;
            g = Math.min(1, Math.max(0, g + (Math.random() - 0.5) * 0.3));
            points.push({
              x: head.x + (tip.x - head.x) * f,
              y: head.y + (tip.y - head.y) * f,
              t: head.t + (now - head.t) * f,
              g
            });
          }
        }
      }
      while (points.length && now - points[0].t > LIFE) points.shift();
      let length = 0;
      for (let i = points.length - 1; i > 0; i--) {
        length += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
        if (length > MAX_LENGTH) {
          points.splice(0, i - 1);
          break;
        }
      }
      draw(now);
      if (points.length <= 2 && Math.abs(dx) + Math.abs(dy) < 0.4) {
        points.length = 0;
        clear();
        last = 0;
        tip.seen = false;
      }
    };
    const off = onPointerFrame(frame);
    const wipe = () => {
      points.length = 0;
      clear();
      tip.seen = false;
      last = 0;
    };
    document.documentElement.addEventListener("pointerleave", wipe);
    window.addEventListener("blur", wipe);
    window.addEventListener("resize", resize, { passive: true });
    return () => {
      off();
      document.documentElement.removeEventListener("pointerleave", wipe);
      window.removeEventListener("blur", wipe);
      window.removeEventListener("resize", resize);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [enabled]);
  return <canvas
    ref={canvasRef}
    aria-hidden="true"
    data-trail={enabled ? "on" : "off"}
    className="cursor-trail pointer-events-none fixed inset-0 z-[80] size-full"
    style={enabled ? void 0 : { display: "none" }}
  />;
}
