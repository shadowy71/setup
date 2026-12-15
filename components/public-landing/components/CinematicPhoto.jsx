import { cn } from "@/components/public-landing/cn";
import { PhotoImg } from "./Photo";
import { useScrollProgress } from "../motion/scroll";
import { usePrefersReducedMotion } from "../motion/reveal";
const PRESETS = {
  "zoom-reveal": { inset: 14, revealZoom: 0.22, zoom: [1.08, 1.02] },
  parallax: { pan: [0, 12], zoom: [1.16, 1.14] },
  "horizontal-pan": { pan: [-14, 0], zoom: [1.2, 1.16] },
  "vertical-pan": { pan: [0, -16], zoom: [1.2, 1.18] },
  wipe: { from: "up", revealZoom: 0.14 },
  crossfade: {},
  float: { drift: [0, -80] },
  "stacked-reveal": { enter: [0, 60], settle: 6, fade: true, revealZoom: 0.08 }
};
function resolve(presets, params) {
  const m = {};
  for (const p of presets) Object.assign(m, PRESETS[p]);
  Object.assign(m, params);
  const outer = {};
  const frame = {};
  const cam = {};
  const pan = m.pan ?? [0, 0];
  const cover = 1 + Math.max(Math.abs(pan[0]), Math.abs(pan[1])) / 100;
  const zoom = m.zoom ?? [cover, cover];
  cam["--z0"] = Math.max(zoom[0], cover);
  cam["--z1"] = Math.max(zoom[1], cover);
  if (pan[0]) cam["--cx"] = `${pan[0]}%`;
  if (pan[1]) cam["--cy"] = `${pan[1]}%`;
  if (m.revealZoom) cam["--zr"] = m.revealZoom;
  let clip = false;
  if (presets.includes("wipe")) {
    clip = true;
    frame[{ up: "--ct", down: "--cb", left: "--cl", right: "--cr" }[m.from ?? "up"]] = "100%";
  }
  if (presets.includes("zoom-reveal")) {
    clip = true;
    const v = `${m.inset ?? 14}%`;
    for (const k of ["--ct", "--cr", "--cb", "--cl"]) frame[k] ?? (frame[k] = v);
  }
  let float = false;
  if (m.drift) {
    float = true;
    outer["--fx"] = `${m.drift[0]}px`;
    outer["--fy"] = `${m.drift[1]}px`;
  }
  if (m.enter) {
    float = true;
    outer["--ex"] = `${m.enter[0]}px`;
    outer["--ey"] = `${m.enter[1]}px`;
  }
  if (m.rotate) {
    float = true;
    outer["--rot"] = `${m.rotate}deg`;
  }
  if (m.settle) {
    float = true;
    outer["--er"] = `${m.settle}deg`;
  }
  if (m.window) {
    outer["--rs"] = m.window[0];
    outer["--re"] = m.window[1];
  }
  return { outer, frame, cam, clip, float, fade: !!m.fade };
}
const INTRO_VAR = { up: "--wt", down: "--wb", left: "--wl", right: "--wr" };
export function CinematicPhoto({
  preset = "parallax",
  params,
  scene = "self",
  ratio,
  fill,
  intro,
  active,
  className,
  frameClassName,
  imgClassName,
  style,
  children,
  ...source
}) {
  const reduced = usePrefersReducedMotion();
  const ref = useScrollProgress("pass", void 0, scene === "self" && !reduced);
  const presets = Array.isArray(preset) ? preset : [preset];
  const m = resolve(presets, params);
  const crossfade = presets.includes("crossfade");
  const frameStyle = { ...m.frame };
  if (ratio) frameStyle.aspectRatio = ratio;
  if (intro) {
    frameStyle[INTRO_VAR[intro.from]] = "100%";
    frameStyle["--d"] = `${intro.delay ?? 0}ms`;
  }
  const frame = <div
    className={cn("relative overflow-hidden bg-sand", fill && "absolute inset-0", m.clip && !intro && "cine-clip", intro && "intro-wipe", frameClassName)}
    style={frameStyle}
  >
      <div className="cine-cam" style={m.cam}>
        <PhotoImg
    {...source}
    className={cn(intro && "intro-kb", imgClassName)}
    style={intro ? { "--d": `${intro.delay ?? 0}ms` } : void 0}
  />
      </div>
    </div>;
  const moving = m.float || m.fade;
  return (
    // The outer box is what the scroll engine measures, so it must never be
    // transformed itself — drift / settling live on the inner .cine-float layer.
    <div
      ref={ref}
      data-active={crossfade ? active ? "" : void 0 : void 0}
      className={cn("cine relative", scene === "self" && "cine-self", crossfade && "cine-xfade", fill && "absolute inset-0", className)}
      style={{ ...m.outer, ...style }}
    >
      {moving ? <div className={cn(m.float && "cine-float", m.fade && "cine-fade", fill && "absolute inset-0")}>
          {frame}
          {children}
        </div> : <>
          {frame}
          {children}
        </>}
    </div>
  );
}
export function CrossfadeStack({
  images,
  index,
  ratio,
  crop,
  sizes,
  widths,
  axis = "y",
  className
}) {
  return <div className={cn("xfade relative overflow-hidden", className)} data-axis={axis} style={{ aspectRatio: ratio }}>
      {images.map((img, i) => <div key={img.src + i} className="xfade-layer" data-state={i === index ? "active" : i < index ? "before" : "after"} aria-hidden={i !== index}>
          <div className="xfade-cam">
            <CinematicPhoto img={img} fill scene="inherit" preset="parallax" params={{ pan: [0, 10], zoom: [1.16, 1.1] }} crop={crop} sizes={sizes} widths={widths} />
          </div>
        </div>)}
    </div>;
}
