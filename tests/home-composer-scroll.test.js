// @vitest-environment jsdom
import React, { act } from 'react';
import { readFileSync } from 'node:fs';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams() }));
vi.mock('@/components/posts/PostComposer', () => ({ PostComposer: () => React.createElement('form', null, React.createElement('textarea', { 'aria-label': 'Post' })) }));
vi.mock('@/components/ui', () => ({ Notice: ({ children }) => React.createElement('div', null, children) }));
import { HomeComposer } from '@/components/home/HomeComposer';
let root; let node;
afterEach(async () => { if (root) await act(async () => root.unmount()); node?.remove(); root = null; delete globalThis.IS_REACT_ACT_ENVIRONMENT; vi.useRealTimers(); });
async function scroll(y) { await act(async () => { Object.defineProperty(window, 'scrollY', { value: y, configurable: true }); window.dispatchEvent(new Event('scroll')); }); }
describe('home composer scroll behavior', () => {
  it('removes the hidden wrapper from layout rather than leaving an empty gap', () => {
    const css = readFileSync('app/styles/home-dashboard.css', 'utf8');
    expect(css).toMatch(/\.home-composer\[data-scroll-hidden='true'\]\s*\{\s*grid-template-rows:\s*0fr/);
    expect(css).toContain('grid-template-rows 240ms');
    expect(css).toContain('prefers-reduced-motion: reduce');
    expect(css).toContain('transition: none');
  });
  it('hides on downward scroll, returns on upward scroll, and stays available after interaction', async () => {
    vi.useFakeTimers();
    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
    globalThis.IS_REACT_ACT_ENVIRONMENT = true; node = document.createElement('div'); document.body.appendChild(node); root = createRoot(node);
    await act(async () => root.render(React.createElement(HomeComposer)));
    const composer = node.querySelector('.home-composer');
    await scroll(160); expect(composer.dataset.scrollHidden).toBe('true');
    await scroll(145); expect(composer.dataset.scrollHidden).toBe('true'); // ignore collapse-induced scroll
    vi.setSystemTime(Date.now() + 300); await scroll(105); expect(composer.dataset.scrollHidden).toBe('false');
    await act(async () => node.querySelector('textarea').focus());
    await scroll(250); expect(composer.dataset.scrollHidden).toBe('false');
  });
});
