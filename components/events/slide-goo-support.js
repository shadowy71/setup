'use client';

import { useEffect, useState } from 'react';

/**
 * Feature-detect whether the browser applies `filter: url(#svg)` to HTML
 * elements (the gooey merge used by the slide knob).
 *
 * Chrome/Firefox/Edge apply it. Safari parses the declaration but does not
 * apply it to HTML elements — and per the CSS filter spec an element whose
 * filter cannot be resolved is NOT PAINTED, so a knob layer that unconditionally
 * carries `filter: url(#…)` vanishes entirely on Safari (the track and label
 * stay, only the ball disappears). The knob must never depend on the filter,
 * so it is gated here as progressive enhancement: without support the
 * droplets render as plain overlapping circles, which read as the same
 * liquid capsule at these sizes.
 *
 * Starts false (SSR-safe, paint-safe) and flips on after a DOM probe.
 */
export function useGooSupport() {
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    // Deferred to a callback (not the effect body): the probe needs a
    // completed layout and one synchronous setState per mount is enough.
    const timer = window.setTimeout(() => {
      try {
        const probe = document.createElement('div');
        probe.style.cssText =
          'position:absolute;visibility:hidden;pointer-events:none;filter:url(#__slide-goo-probe__)';
        document.body.appendChild(probe);
        const computed = window.getComputedStyle(probe).filter;
        probe.remove();
        // Browsers that apply url() filters report the url back; Safari drops
        // the declaration and reports `none`.
        setSupported(computed !== 'none' && computed !== '');
      } catch {
        setSupported(false);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  return supported;
}
