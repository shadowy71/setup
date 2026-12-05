// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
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
  it('moves focus with arrows within the list without hijacking Tab', async () => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    node = document.createElement('div'); document.body.appendChild(node); root = createRoot(node);
    await act(async () => root.render(React.createElement(MobileMenu)));
    await act(async () => node.querySelector('[aria-label="Open menu"]').click());
    const list = node.querySelector('.mobile-menu-list');
    expect(list.getAttribute('role')).toBe('region');
    expect(list.getAttribute('aria-label')).toBe('Menu options');
    expect(list.tabIndex).toBe(0);
    Object.defineProperties(list, { scrollHeight: { configurable: true, value: 1000 }, clientHeight: { configurable: true, value: 300 }, scrollTop: { configurable: true, writable: true, value: 200 } });
    list.dispatchEvent(new Event('scroll'));
    expect(list.dataset.topFade).toBe('true');
    expect(list.dataset.bottomFade).toBe('true');
    list.scrollTop = 700;
    list.dispatchEvent(new Event('scroll'));
    expect(list.dataset.bottomFade).toBe('false');
    const controls = [...list.querySelectorAll('a[href], button:not(:disabled)')];
    controls[0].focus();
    const down = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true });
    await act(async () => controls[0].dispatchEvent(down));
    expect(down.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(controls[1]);
    const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    controls[1].dispatchEvent(tab);
    expect(tab.defaultPrevented).toBe(false);
    const up = new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true });
    await act(async () => controls[1].dispatchEvent(up));
    expect(document.activeElement).toBe(controls[0]);
  });
  it('opens Campus and Explore wheels and returns to the menu', async () => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    node = document.createElement('div'); document.body.appendChild(node); root = createRoot(node);
    await act(async () => root.render(React.createElement(MobileMenu)));
    await act(async () => node.querySelector('[aria-label="Open menu"]').click());
    const option = (label) => [...node.querySelectorAll('[role="option"]')].find((item) => item.textContent === label);
    await act(async () => option('Campus').click());
    expect(node.querySelector('[aria-label="campus destinations"]')).not.toBeNull();
    expect(option('Clubs')).toBeTruthy();
    expect(option('Noticeboard')).toBeTruthy();
    await act(async () => node.querySelector('.mobile-menu-wheel__back').click());
    await act(async () => option('Explore').click());
    expect(node.querySelector('[aria-label="explore destinations"]')).not.toBeNull();
    expect(option('Resources')).toBeTruthy();
    expect(option('Projects')).toBeTruthy();
    await act(async () => node.querySelector('.mobile-menu-wheel__back').click());
    const wheel = node.querySelector('[aria-label="Menu destinations"]');
    wheel.focus();
    const down = new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true });
    await act(async () => wheel.dispatchEvent(down));
    expect(down.defaultPrevented).toBe(true);
    expect(wheel.querySelector('[aria-selected="true"]').textContent).toBe('Explore');
    await act(async () => wheel.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })));
    expect(node.querySelector('[aria-label="explore destinations"]')).not.toBeNull();
  });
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
