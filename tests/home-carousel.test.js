// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Carousel from '@/components/home/carousel/Carousel';
import { RecentPostsCarousel } from '@/components/home/carousel/RecentPostsCarousel';
vi.mock('next/link', () => ({ default: ({ children, prefetch: _prefetch, ...props }) => React.createElement('a', props, children) }));
let node, root;
function setup(reduced = false) {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  window.matchMedia = vi.fn(() => ({ matches: reduced, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  vi.stubGlobal('IntersectionObserver', class { constructor(fn) { this.fn = fn; } observe() { this.fn([{ isIntersecting: true }]); } disconnect() {} });
  vi.useFakeTimers(); node = document.createElement('div'); document.body.appendChild(node); root = createRoot(node);
}
afterEach(async () => { if (root) await act(async () => root.unmount()); node?.remove(); root = null; vi.useRealTimers(); vi.unstubAllGlobals(); delete globalThis.IS_REACT_ACT_ENVIRONMENT; });
const items = ['one', 'two', 'three'].map(key => ({ key, content: React.createElement('a', { href: `/${key}` }, key) }));
describe('Home post carousel', () => {
  it('loops slowly, pauses on hover and lets the reader stop and navigate', async () => {
    setup(); await act(async () => root.render(React.createElement(Carousel, { items, autoplayDelay: 2000 })));
    const selected = () => node.querySelector('.home-carousel__slide[data-active]');
    expect(selected().textContent).toBe('one');
    await act(async () => vi.advanceTimersByTime(2000)); expect(selected().textContent).toBe('two');
    await act(async () => node.querySelector('.home-carousel').dispatchEvent(new MouseEvent('mouseover', { bubbles: true })));
    await act(async () => vi.advanceTimersByTime(5000)); expect(selected().textContent).toBe('two');
    await act(async () => node.querySelector('.home-carousel').dispatchEvent(new MouseEvent('mouseout', { bubbles: true })));
    await act(async () => node.querySelector('[aria-label="Next post"]').click()); expect(selected().textContent).toBe('three');
    await act(async () => vi.advanceTimersByTime(5000)); expect(selected().textContent).toBe('three');
    await act(async () => node.querySelector('[aria-label="Next post"]').click()); expect(selected().textContent).toBe('one');
    expect([...node.querySelectorAll('.home-carousel__slide')].filter(el => el.hasAttribute('inert'))).toHaveLength(2);
  });
  it('disables autoplay for reduced motion while retaining manual navigation', async () => {
    setup(true); await act(async () => root.render(React.createElement(Carousel, { items, autoplayDelay: 2000 })));
    await act(async () => vi.advanceTimersByTime(5000)); expect(node.querySelector('[data-active]').textContent).toBe('one');
    await act(async () => node.querySelector('[aria-label="Next post"]').click()); expect(node.querySelector('[data-active]').textContent).toBe('two');
  });
  it('uses real, eligible posts and leaves hidden posts out', async () => {
    setup(true); const feed = [{ post: { id: '123', body: 'Real text', author_username: 'student' } }, { post: { id: '456', body: 'Hidden', status: 'hidden' } }, { type: 'event', id: 'event-1', title: 'Campus event' }];
    await act(async () => root.render(React.createElement(RecentPostsCarousel, { feed })));
    expect(node.querySelector('a').getAttribute('href')).toBe('/post/123'); expect(node.textContent).toContain('Real text'); expect(node.textContent).not.toContain('Hidden');
  });
});
