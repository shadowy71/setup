// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ path: '/home' }));
vi.mock('next/navigation', () => ({ usePathname: () => state.path }));
vi.mock('next/link', () => ({ default: ({ children, prefetch: _prefetch, onClick, ...props }) => React.createElement('a', { ...props, onClick: (event) => { onClick?.(event); event.preventDefault(); } }, children) }));
vi.mock('@/components/layout/MessageUnreadBadge', () => ({ MessageUnreadBadge: () => React.createElement('span', { 'data-badge': 'chat' }) }));
import { BottomNav } from '@/components/layout/BottomNav';

let root; let node;
afterEach(async () => { if (root) await act(async () => root.unmount()); node?.remove(); root = null; vi.restoreAllMocks(); delete globalThis.IS_REACT_ACT_ENVIRONMENT; });

describe('bottom dock gooey transition', () => {
  it('keeps five real links, active state and chat badge; animates only on selection', async () => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true; state.path = '/home';
    window.matchMedia = vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    const frames = []; vi.spyOn(window, 'requestAnimationFrame').mockImplementation((fn) => { frames.push(fn); return frames.length; });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function () { const i = [...(this.parentNode?.children || [])].indexOf(this); const left = this.classList.contains('tab-item') ? Math.max(0, i - 1) * 60 : 0; return { left, top: 0, width: this.classList.contains('tab-item') ? 60 : 300, height: 64, right: left + 60, bottom: 64, x: left, y: 0, toJSON() {} }; });
    node = document.createElement('div'); document.body.appendChild(node); root = createRoot(node);
    await act(async () => root.render(React.createElement(BottomNav)));
    const links = [...node.querySelectorAll('.tab-item')];
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/home', '/explore', '/campus/events', '/chat', '/profile']);
    expect(links[0].getAttribute('aria-current')).toBe('page');
    expect(links[3].querySelector('[data-badge="chat"]')).not.toBeNull();
    const effect = node.querySelector('.bottom-dock-goo'); expect(effect.style.visibility).not.toBe('visible');
    await act(async () => links[1].dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 })));
    expect(effect.style.visibility).toBe('visible'); expect(frames.length).toBeGreaterThan(0);
    await act(async () => frames[0](performance.now() + 200));
    expect([...effect.querySelectorAll('circle')].some((circle) => Number(circle.getAttribute('r')) > 0)).toBe(true);
    await act(async () => { state.path = '/explore'; root.render(React.createElement(BottomNav)); });
    expect(links[1].getAttribute('aria-current')).toBe('page');
    expect(effect.style.visibility).toBe('visible');
  });
  it('does not animate for reduced motion', async () => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true; state.path = '/home';
    window.matchMedia = vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    const raf = vi.spyOn(window, 'requestAnimationFrame');
    node = document.createElement('div'); document.body.appendChild(node); root = createRoot(node);
    await act(async () => root.render(React.createElement(BottomNav)));
    await act(async () => node.querySelectorAll('.tab-item')[1].dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 })));
    expect(raf).not.toHaveBeenCalled();
    expect(node.querySelector('.bottom-dock-goo').style.visibility).not.toBe('visible');
  });
});
