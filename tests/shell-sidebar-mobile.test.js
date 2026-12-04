// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
vi.mock('next/navigation', () => ({ usePathname: () => '/home' }));
vi.mock('@/components/layout/Sidebar', () => ({ Sidebar: ({ mobile, compact, onClose }) => React.createElement('aside', { id: 'app-sidebar', 'data-mobile': String(mobile), 'data-compact': String(compact), tabIndex: -1 }, React.createElement('button', { onClick: onClose }, 'Close')) }));
vi.mock('@/components/layout/ShellHeader', () => ({ ShellHeader: ({ onToggleSidebar }) => React.createElement('button', { className: 'sidebar-toggle', onClick: onToggleSidebar }, 'Toggle') }));
import { ShellFrame } from '@/components/layout/ShellFrame';
let root; let node;
afterEach(async () => { if (root) await act(async () => root.unmount()); node?.remove(); root = null; delete globalThis.IS_REACT_ACT_ENVIRONMENT; });
describe('mobile sidebar', () => {
  it('starts closed on mobile, opens only on request and closes when returning from desktop', async () => {
    let listener; let isMobile = true;
    window.matchMedia = vi.fn((query) => query.includes('max-width') ? { get matches() { return isMobile; }, addEventListener: (_, fn) => { listener = fn; }, removeEventListener: vi.fn() } : { matches: false });
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    node = document.createElement('div'); document.body.appendChild(node); root = createRoot(node);
    await act(async () => root.render(React.createElement(ShellFrame, null, 'Content')));
    const host = () => node.querySelector('.sidebar-host');
    expect(host().hidden).toBe(true);
    expect(node.querySelector('.app-frame').dataset.sidebarMode).toBe('mobile');
    await act(async () => node.querySelector('.sidebar-toggle').click());
    expect(host().hidden).toBe(false); expect(node.querySelector('.sidebar-backdrop')).not.toBeNull();
    await act(async () => { isMobile = false; listener(); });
    expect(node.querySelector('.app-frame').dataset.sidebarMode).toBe('desktop');
    expect(host().hidden).toBe(false);
    expect(node.querySelector('#app-sidebar').dataset.compact).toBe('true');
    await act(async () => node.querySelector('.sidebar-toggle').click());
    expect(node.querySelector('#app-sidebar').dataset.compact).toBe('false');
    await act(async () => { isMobile = true; listener(); });
    expect(host().hidden).toBe(true); expect(node.querySelector('.sidebar-backdrop')).toBeNull();
    await act(async () => { isMobile = false; listener(); });
    expect(node.querySelector('#app-sidebar').dataset.compact).toBe('false');
  });
});
