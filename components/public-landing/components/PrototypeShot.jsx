import { cn } from "@/components/public-landing/cn";
const SIZES = "(min-width: 1024px) 360px, 62vw";
function srcSet(name) {
  return `/landing/shots/${name}-720.webp 720w, /landing/shots/${name}-1080.webp 1080w`;
}
export function PrototypeShot({
  name,
  alt,
  className,
  priority = false
}) {
  return <img
    src={`/landing/shots/${name}-720.webp`}
    srcSet={srcSet(name)}
    sizes={SIZES}
    alt={alt}
    width={720}
    height={1552}
    loading={priority ? "eager" : "lazy"}
    fetchPriority={priority ? "high" : "auto"}
    decoding={priority ? "sync" : "async"}
    onError={(event) => { event.currentTarget.style.display = "none"; }}
    className={cn(
      "absolute inset-0 z-20 size-full bg-app object-cover",
      className
    )}
  />;
}
