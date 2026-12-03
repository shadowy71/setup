// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('gsap', () => ({ gsap: { timeline: () => ({ to: vi.fn(), set: vi.fn(), kill: vi.fn() }), set: vi.fn() } }));
vi.mock('@/components/clubs/ClubCard', () => ({ ClubCard: ({ club }) => React.createElement('a', { href: `/c/${club.slug}` }, club.name) }));
import { ClubCardSwap } from '@/components/explore/ClubCardSwap';

let node, root;
afterEach(async () => { if (root) await act(async () => root.unmount()); node?.remove(); root = null; vi.unstubAllGlobals(); delete globalThis.IS_REACT_ACT_ENVIRONMENT; });
describe('Explore club card stack', () => {
  it('exposes one real link at a time and supports manual navigation with reduced motion', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} }));
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    node = document.createElement('div'); document.body.appendChild(node); root = createRoot(node);
    await act(async () => root.render(React.createElement(ClubCardSwap, { clubs: [{ id: '1', slug: 'first', name: 'First' }, { id: '2', slug: 'second', name: 'Second' }] })));
    const cards = node.querySelectorAll('.club-swap__card');
    expect(cards[0].querySelector('a').getAttribute('href')).toBe('/c/first');
    expect(cards[1].hasAttribute('inert')).toBe(true);
    await act(async () => node.querySelector('[aria-label="Next club"]').click());
    expect(cards[0].hasAttribute('inert')).toBe(true);
    expect(cards[1].hasAttribute('inert')).toBe(false);
    expect(cards[1].querySelector('a').getAttribute('href')).toBe('/c/second');
  });
});
