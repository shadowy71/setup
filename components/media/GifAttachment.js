import Image from 'next/image';
import { cn } from '@/lib/utils';

/**
 * Renders stored KLIPY and historical GIPHY references.
 *
 * A GIF is an external image whose real size is only known once it has
 * downloaded, so it must never be allowed to dictate its own layout:
 *
 *  - New references carry the provider's width/height. Those become the
 *    `width`/`height` attributes, so the browser reserves exactly the right
 *    box before the first frame arrives, and `aspect-ratio` keeps it while
 *    the CSS max-height/max-width caps scale it down. Zero layout shift.
 *  - Older references predate that (no dimensions stored). They render in a
 *    fixed 16:9 frame with `object-contain`: the card keeps its size no
 *    matter what shape the GIF turns out to be.
 */
export function GifAttachment({ gif, className = '' }) {
  if (!gif?.url) return null;

  const width = Math.round(Number(gif.width));
  const height = Math.round(Number(gif.height));
  // A stored 1×1 is a placeholder, not a picture: treat it as unknown rather
  // than reserving a square for a landscape GIF.
  const measured = Number.isFinite(width) && Number.isFinite(height) && width >= 16 && height >= 16;

  if (!measured) {
    return (
      <span
        className={cn(
          'flex max-h-72 w-full max-w-[20rem] overflow-hidden rounded-[var(--radius-md)] border border-line bg-surface-2',
          className,
        )}
        style={{ aspectRatio: '16 / 9' }}
      >
        <Image
          src={gif.url}
          alt={gif.title || 'GIF'}
          width={320}
          height={180}
          unoptimized
          loading="lazy"
          decoding="async"
          className="h-full w-full object-contain"
        />
      </span>
    );
  }

  return (
    <Image
      src={gif.url}
      alt={gif.title || 'GIF'}
      width={width}
      height={height}
      unoptimized
      loading="lazy"
      decoding="async"
      style={{ aspectRatio: `${width} / ${height}` }}
      className={cn(
        'block h-auto max-h-72 w-auto max-w-full rounded-[var(--radius-md)] border border-line bg-surface-2',
        className,
      )}
    />
  );
}
