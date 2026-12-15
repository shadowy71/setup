import { useCallback } from "react";
import { cn } from "@/components/public-landing/cn";
import { imgUrl } from "../data";
export function PhotoImg({
  img,
  sizes = "50vw",
  widths = [480, 800, 1200, 1600],
  priority,
  crop,
  className,
  style
}) {
  const h = (w) => crop ? Math.round(w * crop[1] / crop[0]) : void 0;
  const srcSet = widths.map((w) => `${imgUrl(img.src, w, h(w))} ${w}w`).join(", ");
  const onLoad = useCallback((e) => {
    e.currentTarget.setAttribute("data-loaded", "");
  }, []);
  const ref = useCallback((node) => {
    if (node?.complete && node.naturalWidth) node.setAttribute("data-loaded", "");
  }, []);
  const fallback = widths[1] ?? widths[0];
  return <img
    ref={ref}
    src={imgUrl(img.src, fallback, h(fallback))}
    srcSet={srcSet}
    sizes={sizes}
    alt={img.alt}
    loading={priority ? "eager" : "lazy"}
    decoding="async"
    fetchPriority={priority ? "high" : "auto"}
    draggable={false}
    onLoad={onLoad}
    onError={(event) => {
      const node = event.currentTarget;
      if (node.dataset.fallback) return;
      node.dataset.fallback = 'true';
      node.removeAttribute('srcset');
      node.alt = 'AI-generated illustrative image';
      node.src = img.fallback;
    }}
    style={style}
    className={cn("photo-img grade absolute inset-0 size-full object-cover", className)}
  />;
}
export function Photo({ ratio, className, imgClassName, style, ...source }) {
  return <div className={cn("relative overflow-hidden bg-sand", className)} style={{ aspectRatio: ratio, ...style }}>
      <PhotoImg {...source} className={imgClassName} />
    </div>;
}
