// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { CampusProfileCard } from '@/components/profile/profile-card/CampusProfileCard';

let root; let container;
afterEach(async () => { if (root) await act(async () => root.unmount()); container?.remove(); root = null; vi.restoreAllMocks(); vi.unstubAllGlobals(); delete globalThis.IS_REACT_ACT_ENVIRONMENT; });
it('uses the real identity without inventing a presence or contact action, and respects reduced motion', async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  window.matchMedia = vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  const raf = vi.spyOn(window, 'requestAnimationFrame');
  container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container);
  await act(async () => root.render(React.createElement(CampusProfileCard, { name: "A Student", username: "student" }, React.createElement("div", null, "A Student", React.createElement("span", null, "@student")))));
  expect(container.textContent).toContain('A Student'); expect(container.textContent).toContain('@student');
  expect(container.textContent).not.toContain('Online'); expect(container.querySelector('button')).toBeNull();
  expect(container.querySelector('.profile-card__content')).not.toBeNull();
  expect(container.querySelectorAll('.profile-card__tile')).toHaveLength(0);
  await act(async () => container.querySelector('.profile-card').dispatchEvent(new MouseEvent('pointerenter', { bubbles: true })));
  expect(raf).not.toHaveBeenCalled();
});
