// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

const renders = vi.hoisted(() => ({ count: 0 }));
vi.mock('@/components/content/ContentCard', () => ({ ContentCard: ({ title }) => { renders.count += 1; return React.createElement('div', null, title); } }));
vi.mock('@/components/posts/PostCard', () => ({ PostCard: ({ reactions }) => { renders.count += 1; return React.createElement('div', null, reactions.count); } }));
import { StreamItem } from '@/components/home/StreamItem';
let node, root;
afterEach(async () => { if (root) await act(async () => root.unmount()); node?.remove(); root = null; delete globalThis.IS_REACT_ACT_ENVIRONMENT; });

describe('Home stream rendering', () => {
  it('does not rerender unchanged cards on parent updates, but does reflect changed rows and reactions', async () => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true; renders.count = 0;
    node = document.createElement('div'); document.body.appendChild(node); root = createRoot(node);
    const item = { type: 'post', id: 'p', post: { id: 'p' } };
    const render = (row, count) => React.createElement(StreamItem, { item: row, post: row.post, currentUserId: 'u', canModerate: false, reactions: { count, mine: false } });
    await act(async () => root.render(render(item, 1))); expect(renders.count).toBe(1);
    await act(async () => root.render(render(item, 1))); expect(renders.count).toBe(1);
    await act(async () => root.render(render(item, 2))); expect(renders.count).toBe(2); expect(node.textContent).toBe('2');
    await act(async () => root.render(render({ ...item, post: { ...item.post } }, 2))); expect(renders.count).toBe(3);
  });
});
