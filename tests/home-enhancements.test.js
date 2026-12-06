// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { eventCountdown } from '@/components/home/EventCountdown';
import { SavePostButton } from '@/components/posts/SavePostButton';
import { SavedFeed } from '@/components/home/SavedFeed';
vi.mock('next/link', () => ({ default: ({ children, prefetch: _prefetch, ...props }) => React.createElement('a', props, children) }));
let node, root;
afterEach(async () => { if (root) await act(async () => root.unmount()); node?.remove(); localStorage.clear(); root = null; delete globalThis.IS_REACT_ACT_ENVIRONMENT; });
describe('Home additions', () => {
  it('calculates event start labels in India time without claiming past events are upcoming', () => {
    const now = Date.parse('2026-12-04T18:30:00Z'); // midnight 5 Dec IST
    expect(eventCountdown('2026-12-05', '01:00:00', now)).toBe('Starts in 1 hr');
    expect(eventCountdown('2026-12-06', null, now)).toBe('Starts tomorrow');
    expect(eventCountdown('2026-12-08', null, now)).toBe('Starts in 3 days');
    expect(eventCountdown('2026-12-04', null, now)).toBeNull();
    expect(eventCountdown('2026-12-05', '00:00:00', now)).toBeNull();
    expect(eventCountdown('2026-02-30', null, now)).toBeNull();
    expect(eventCountdown('2026-12-30', null, now)).toBeNull();
  });
  it('saves only post ids per profile and displays a usable private browser list', async () => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true; node = document.createElement('div'); document.body.appendChild(node); root = createRoot(node);
    const postId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    const render = (user) => React.createElement(React.Fragment, null, React.createElement(SavePostButton, { postId, userId: user }), React.createElement(SavedFeed, { userId: user, feed: [{ post: { id: postId, body: 'Actual post' } }] }));
    await act(async () => root.render(render('user-a')));
    expect(node.textContent).toContain('No saved posts yet');
    await act(async () => node.querySelector('[aria-label="Save post"]').click());
    expect(node.querySelector('[aria-pressed="true"]')).not.toBeNull(); expect(node.querySelector('a').getAttribute('href')).toBe(`/post/${postId}`);
    expect(localStorage.getItem('campus:saved-posts:v1:user-a')).toBe(JSON.stringify([postId]));
    await act(async () => root.render(render('user-b'))); expect(node.textContent).toContain('No saved posts yet');
    await act(async () => root.render(render('user-a'))); await act(async () => node.querySelector('[aria-label="Remove saved post"]').click()); expect(node.textContent).toContain('No saved posts yet');
  });
});
