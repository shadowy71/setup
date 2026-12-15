import { cn } from "@/components/public-landing/cn";
const isSpace = (ch) => ch === " " || ch === "\xA0";
export function ScrubText({
  children,
  className,
  stagger = 0.018,
  turn = 5,
  start = 0.06
}) {
  const tokens = children.split(/(\s+)/);
  let index = 0;
  const words = [];
  for (const token of tokens) {
    if (!token) continue;
    if (isSpace(token[0])) {
      words.push({ space: true, key: `s${index}` });
      index += token.length;
    } else {
      const glyphs = [];
      for (const ch of token) glyphs.push({ ch, i: index++ });
      words.push({ glyphs, key: `w${index}` });
    }
  }
  return <span
    className={cn("scrub", className)}
    data-reveal=""
    data-in=""
    role="text"
    style={{ ["--sr"]: `${turn}deg` }}
  >
      {words.map(
    (w) => "space" in w ? " " : <span key={w.key} className="scrub-w">
            {w.glyphs.map(({ ch, i }) => <span
      key={i}
      className="scrub-g"
      style={{ ["--ss"]: (start + i * stagger).toFixed(3) }}
    >
                {ch}
              </span>)}
          </span>
  )}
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
