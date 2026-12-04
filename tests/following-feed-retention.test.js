// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

let onLive;
const subscribe = (fn) => { onLive = fn; return () => {}; };
vi.mock('next/link', () => ({ default: ({ children, ...props }) => React.createElement('a', props, children) }));
vi.mock('@/components/layout/LiveFeedProvider', () => ({ useLiveFeed: () => ({ subscribe }) }));
vi.mock('@/components/ui', () => ({ Button: ({ children, ...props }) => React.createElement('button', props, children), Notice: ({ children }) => React.createElement('div', null, children), EmptyState: () => null }));
vi.mock('@/components/posts/PostCard', () => ({ PostCard: ({ post }) => React.createElement('div', { 'data-post': post.id }, post.id) }));
vi.mock('@/components/home/StreamItem', () => ({ StreamSlot: ({ children }) => React.createElement('div', null, children) }));
import { FollowingFeed } from '@/components/home/FollowingFeed';

let node, root;
afterEach(async () => { if (root) await act(async () => root.unmount()); node?.remove(); vi.unstubAllGlobals(); root = null; delete globalThis.IS_REACT_ACT_ENVIRONMENT; });
const flush = async () => { await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); }); };

describe('following feed retention', () => {
  it('keeps five pages, deduplicates, retains card nodes through refresh and handles failures', async () => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    let fail = false;
    const fetchMock = vi.fn(async (url) => {
      const offset = Number(new URL(url, 'http://localhost').searchParams.get('offset'));
      if (fail && offset === 50) return { ok: false, status: 503 };
      const posts = Array.from({ length: 10 }, (_, i) => ({ id: String(offset + i), kind: 'post', author_id: 'author' }));
      if (offset === 10) posts.push(posts[0]);
      return { ok: true, json: async () => ({ ok: true, posts, page: { offset, limit: 10, hasMore: offset < 50 } }) };
    });
    vi.stubGlobal('fetch', fetchMock);
    node = document.createElement('div'); document.body.appendChild(node); root = createRoot(node);
    await act(async () => root.render(React.createElement(FollowingFeed, { currentUserId: 'me' })));
    await flush();
    for (let i = 0; i < 4; i++) { await act(async () => node.querySelector('button').click()); await flush(); }
    expect(node.querySelectorAll('[data-post]')).toHaveLength(50);
    const first = node.querySelector('[data-post="0"]');
    await act(async () => onLive()); await flush();
    expect(node.querySelectorAll('[data-post]')).toHaveLength(50);
    expect(node.querySelector('[data-post="0"]')).toBe(first);
    fail = true;
    await act(async () => node.querySelector('button').click()); await flush();
    expect(node.querySelectorAll('[data-post]')).toHaveLength(50);
    expect(node.textContent).toContain('could not be loaded');
    fail = false;
    await act(async () => [...node.querySelectorAll('button')].find((el) => el.textContent === 'Try again').click()); await flush();
    expect(node.querySelectorAll('[data-post]')).toHaveLength(60);
    expect(node.querySelector('[data-post="0"]')).toBe(first);
  });
});
