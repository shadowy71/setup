// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import { usePageProgress } from '@/components/public-landing/motion/scroll';

let root; let node;
afterEach(async () => {
  if (root) await act(async () => root.unmount());
  node?.remove(); root = null;
  vi.restoreAllMocks(); vi.unstubAllGlobals();
  delete globalThis.IS_REACT_ACT_ENVIRONMENT;
});
function Header() { const ref = usePageProgress(); return React.createElement('header', { ref }); }
describe('landing rendering work', () => {
  it('coalesces nav updates, scopes variables to the header and removes listeners on unmount', async () => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    let callback; const request = vi.fn((fn) => { callback = fn; return 42; }); const cancel = vi.fn();
    vi.stubGlobal('requestAnimationFrame', request); vi.stubGlobal('cancelAnimationFrame', cancel);
    const add = vi.spyOn(window, 'addEventListener'); const remove = vi.spyOn(window, 'removeEventListener');
    node = document.createElement('div'); document.body.appendChild(node); root = createRoot(node);
    await act(async () => root.render(React.createElement(Header)));
    expect(node.querySelector('header').style.getPropertyValue('--pg')).toBe('0.0000');
    expect(document.documentElement.style.getPropertyValue('--pg')).toBe('');
    window.dispatchEvent(new Event('scroll')); window.dispatchEvent(new Event('scroll'));
    expect(request).toHaveBeenCalledTimes(1); callback();
    window.dispatchEvent(new Event('resize'));
    await act(async () => root.unmount()); root = null;
    expect(cancel).toHaveBeenCalledWith(42);
    const onScroll = add.mock.calls.find(([type]) => type === 'scroll')[1];
    expect(remove).toHaveBeenCalledWith('scroll', onScroll);
  });
  it('keeps carousel scroll interpolation out of React renders and batches pointer reads', () => {
    const carousel = fs.readFileSync('components/public-landing/components/EditorialCarousel.jsx', 'utf8');
    const pointer = fs.readFileSync('components/public-landing/motion/pointer.js', 'utf8');
    expect(carousel).not.toContain('setSp(');
    expect(carousel).toContain('calc(var(--p) *');
    expect(pointer).toContain('const magnetRects = magnets.map');
    expect(pointer).not.toContain('s.setProperty("--pmx"');
  });
});
