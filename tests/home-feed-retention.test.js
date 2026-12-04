// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

let onLive;
const subscribe = (fn) => { onLive = fn; return () => {}; };
const revision = () => 0;
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }) }));
vi.mock('next/link', () => ({ default: ({ children, ...props }) => React.createElement('a', props, children) }));
vi.mock('@/components/layout/LiveFeedProvider', () => ({ useLiveFeed: () => ({ subscribe, revision, invalidate: () => {} }) }));
vi.mock('@/components/ui', () => ({ Button: ({ children, ...props }) => React.createElement('button', props, children), Notice: ({ children }) => React.createElement('div', null, children), Toast: () => null, WordLoader: () => null, CascadeLoader: () => null, EmptyState: () => null }));
vi.mock('@/components/home/HomeComposer', () => ({ HomeComposer: () => null }));
vi.mock('@/components/home/IslandMotion', () => ({ IslandMotion: ({ children }) => children }));
vi.mock('@/components/home/HomeInstallCard', () => ({ HomeInstallCard: () => null }));
vi.mock('@/components/home/HomePulse', () => ({ HomePulse: () => null, HomeZone: () => null }));
vi.mock('@/components/home/HomeRail', () => ({ HomeRail: () => null }));
vi.mock('@/components/home/FollowingFeed', () => ({ FollowingFeed: () => null }));
vi.mock('@/components/home/HomeFeedNavigation', () => ({ HomeFeedNavigation: () => null }));
vi.mock('@/components/home/StreamItem', () => ({ StreamItem: ({ item }) => React.createElement('div', { 'data-post': item.id }, item.id), StreamSlot: ({ children }) => React.createElement('div', null, children) }));
import { HomeFeedClient } from '@/components/home/HomeFeedClient';
import { clearHomeFeedCache } from '@/components/home/homeFeedCache';

let root, node;
afterEach(async () => { if (root) await act(async () => root.unmount()); node?.remove(); clearHomeFeedCache('test-user'); vi.unstubAllGlobals(); root = null; delete globalThis.IS_REACT_ACT_ENVIRONMENT; });
const flush = async () => { await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); }); };

describe('Home paginated feed', () => {
  it('retains five pages and stable nodes through refresh, then retries a failed page', async () => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    let fail = false;
    vi.stubGlobal('fetch', vi.fn(async (url) => {
      const offset = Number(new URL(url, 'http://localhost').searchParams.get('offset') || 0);
      if (fail && offset === 50) return { ok: false, status: 503 };
      const feed = Array.from({ length: 10 }, (_, i) => ({ id: String(offset + i), type: 'post', post: { id: String(offset + i) }, createdAt: new Date(2000000000000 - (offset + i) * 1000).toISOString() }));
      return { ok: true, json: async () => ({ ok: true, feed, page: { offset, limit: 10, hasMore: offset < 50 }, events: [], notices: [], trending: [] }) };
    }));
    node = document.createElement('div'); document.body.appendChild(node); root = createRoot(node);
    const props = { user: { profile: { username: 'student', display_name: 'Student' } }, userId: 'test-user', currentUserId: 'test-user', canPost: true };
    await act(async () => root.render(React.createElement(HomeFeedClient, props))); await flush();
    const more = () => node.querySelector('[aria-label="Show 10 more entries"]');
    for (let i = 0; i < 4; i++) { await act(async () => more().click()); await flush(); }
    expect(node.querySelectorAll('[data-post]')).toHaveLength(50);
    const first = node.querySelector('[data-post="0"]');
    await act(async () => { onLive({ reason: 'other' }); });
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 750)); }); await flush();
    expect(node.querySelectorAll('[data-post]')).toHaveLength(50);
    expect(node.querySelector('[data-post="0"]')).toBe(first);
    fail = true; await act(async () => more().click()); await flush();
    expect(node.querySelectorAll('[data-post]')).toHaveLength(50);
    fail = false; await act(async () => more().click()); await flush();
    expect(node.querySelectorAll('[data-post]')).toHaveLength(60);
    expect(node.querySelector('[data-post="0"]')).toBe(first);
  });
});
