// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams() }));
vi.mock('@/components/posts/PostComposer', () => ({ PostComposer: () => React.createElement('form', null, React.createElement('textarea', { 'aria-label': 'Post' })) }));
vi.mock('@/components/ui', () => ({ Notice: ({ children }) => React.createElement('div', null, children) }));
import { HomeComposer } from '@/components/home/HomeComposer';
let root; let node;
afterEach(async () => { if (root) await act(async () => root.unmount()); node?.remove(); root = null; delete globalThis.IS_REACT_ACT_ENVIRONMENT; });
describe('home composer scroll behavior', () => {
  it('stays mounted and accessible across rapid scrolls and viewport resize', async () => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true; node = document.createElement('div'); document.body.appendChild(node); root = createRoot(node);
    await act(async () => root.render(React.createElement(HomeComposer)));
    const composer = node.querySelector('.home-composer');
    expect(composer.querySelector('.home-composer__collapse, .home-composer__open')).toBeNull();
    for (const y of [160, 600, 100, 900, 0]) {
      await act(async () => { Object.defineProperty(window, 'scrollY', { value: y, configurable: true }); window.dispatchEvent(new Event('scroll')); window.dispatchEvent(new Event('resize')); });
      expect(node.querySelector('.home-composer')).toBe(composer);
      expect(composer.hasAttribute('inert')).toBe(false);
      expect(composer.querySelector('textarea')).not.toBeNull();
    }
  });
});
