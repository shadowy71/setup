// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { ShowcaseNav } from '@/components/public-landing/components/ShowcaseNav';

let root; let node;
afterEach(async () => {
  if (root) await act(async () => root.unmount());
  node?.remove(); root = null; node = null;
  vi.unstubAllGlobals(); delete globalThis.IS_REACT_ACT_ENVIRONMENT;
});
describe('landing menu icon', () => {
  it('retains the same strokes while opening and closing the accessible menu', async () => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} });
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    node = document.createElement('div'); document.body.appendChild(node); root = createRoot(node);
    await act(async () => root.render(React.createElement(ShowcaseNav)));
    const button = node.querySelector('[aria-controls="platform-menu"]');
    const lines = [...button.querySelectorAll('.landing-menu-icon__line')];
    expect(lines).toHaveLength(2);
    expect(button.getAttribute('aria-expanded')).toBe('false');
    await act(async () => button.click());
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(node.querySelector('#platform-menu').hidden).toBe(false);
    expect(button.querySelectorAll('.landing-menu-icon__line')[0]).toBe(lines[0]);
    await act(async () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })));
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(node.querySelector('#platform-menu').hidden).toBe(true);
  });
  it('switches and persists the landing theme without changing the app theme', async () => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} });
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    document.documentElement.setAttribute('data-theme', 'dark');
    document.documentElement.setAttribute('data-landing-theme', 'light');
    window.localStorage.removeItem('campusplus-landing-theme');
    node = document.createElement('div'); document.body.appendChild(node); root = createRoot(node);
    await act(async () => root.render(React.createElement(ShowcaseNav)));
    const button = node.querySelector('.landing-theme-toggle');
    expect(button.getAttribute('aria-label')).toBe('Switch to dark mode');
    await act(async () => button.click());
    expect(document.documentElement.getAttribute('data-landing-theme')).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(window.localStorage.getItem('campusplus-landing-theme')).toBe('dark');
    expect(button.getAttribute('aria-label')).toBe('Switch to light mode');
    await act(async () => button.click());
    expect(document.documentElement.getAttribute('data-landing-theme')).toBe('light');
    window.localStorage.removeItem('campusplus-landing-theme');
  });
  it('animates transforms and disables motion for reduced-motion users', () => {
    const css = readFileSync('app/styles/public-landing-atmosphere.css', 'utf8');
    expect(css).toContain('rotate(45deg)');
    expect(css).toContain('rotate(-45deg)');
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.landing-menu-icon__line::before\s*\{\s*transition: none/);
    expect(css).toContain('340ms cubic-bezier(.2, 1.55, .35, 1) 160ms');
  });
});
