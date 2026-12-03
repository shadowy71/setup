/**
 * Decorative star layers adapted from the supplied Parallax Stars reference.
 * A deterministic seed keeps server and browser output identical and avoids
 * rebuilding hundreds of shadows on every render.
 */
function makeStars(count, seed) {
  let state = seed;
  const next = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state % 2000; };
  return Array.from({ length: count }, () => `${next()}px ${next()}px currentColor`).join(', ');
}

const LAYERS = [
  { name: 'small', shadows: makeStars(300, 17) },
  { name: 'medium', shadows: makeStars(100, 71) },
  { name: 'large', shadows: makeStars(45, 151) },
];

export function ParallaxStars() {
  return <div className="parallax-stars" aria-hidden="true">
    <div className="parallax-stars__atmosphere" />
    {LAYERS.map((layer) => <span key={layer.name} className={`parallax-stars__layer parallax-stars__layer--${layer.name}`} style={{ boxShadow: layer.shadows }} />)}
  </div>;
}
