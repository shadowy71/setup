// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/link', () => ({ default: ({ children, ...props }) => React.createElement('a', props, children) }));
vi.mock('@/components/ui', () => ({
  Sheet: ({ open, title, children }) => open ? React.createElement('div', { role: 'dialog', 'aria-label': title }, children) : null,
  IdentityMark: () => null, StaffDot: () => null,
}));
vi.mock('@/components/layout/MessageUnreadBadge', () => ({ MessageUnreadBadge: () => null }));
vi.mock('@/components/auth/SignOutButton', () => ({ SignOutButton: () => null }));
vi.mock('@/components/search/CommandPalette', () => ({ openCommandPalette: () => {} }));
import { MobileMenu } from '@/components/layout/MobileMenu';

let root, node;
afterEach(async () => { if (root) await act(async () => root.unmount()); node?.remove(); root = null; delete globalThis.IS_REACT_ACT_ENVIRONMENT; });
describe('mobile menu', () => {
  it('keeps the sheet and opens the authorized create choices inside it', async () => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    node = document.createElement('div'); document.body.appendChild(node); root = createRoot(node);
    await act(async () => root.render(React.createElement(MobileMenu, { createItems: [{ href: '/home?compose=post', label: 'Post', icon: 'plus' }] })));
    await act(async () => node.querySelector('[aria-label="Open menu"]').click());
    expect(node.querySelector('[role="dialog"]').getAttribute('aria-label')).toBe('Menu');
    for (const href of ['/home', '/explore', '/market', '/campus/events', '/clubs', '/communities', '/campus', '/timetable', '/map']) expect(node.querySelector(`a[href="${href}"]`)).not.toBeNull();
    const button = [...node.querySelectorAll('button')].find((item) => item.textContent === 'Create');
    await act(async () => button.click());
    expect(node.querySelector('[role="dialog"]').getAttribute('aria-label')).toBe('Create');
    expect(node.querySelector('a[href="/home?compose=post"]').textContent).toContain('Post');
    await act(async () => node.querySelector('a[href="/home?compose=post"]').click());
    expect(node.querySelector('[role="dialog"]')).toBeNull();
  });
});
