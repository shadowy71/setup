import { cn } from "@/components/public-landing/cn";
const isSpace = (ch) => ch === " " || ch === "\xA0";
export function ScrubText({
  children,
  className,
  stagger = 0.018,
  turn = 5,
  start = 0.06
}) {
  // Animate words rather than hundreds of individually composited letters.
  // Whitespace remains text, so wrapping and accessible names are unchanged.
  const tokens = children.split(/(\s+)/);
  let offset = 0;
  const parts = [];
  for (const token of tokens) {
    const current = offset;
    offset += token.length;
    if (!token || isSpace(token[0])) parts.push(token);
    else parts.push(<span key={current} className="scrub-w"><span className="scrub-g" style={{ ["--ss"]: (start + current * stagger).toFixed(3) }}>{token}</span></span>);
  }
  return <span
    className={cn("scrub", className)}
    data-reveal=""
    data-in=""
    style={{ ["--sr"]: `${turn}deg` }}
  >
    {parts}
  </span>;
}
export function ScrubLine({
  text,
  accent,
  className,
  accentClassName
}) {
  return <span className={className}>
      <ScrubText>{text}</ScrubText>
      {accent ? <span className={accentClassName}>
          <ScrubText>{accent}</ScrubText>
        </span> : null}
    </span>;
}
