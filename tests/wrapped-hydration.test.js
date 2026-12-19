// @vitest-environment jsdom
import React, { act } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import WrappedExperience from '@/components/wrapped/WrappedExperience';

vi.mock('@/public/brand/campus-mark.webp', () => ({ default: { src: '/test-campus-mark.webp' } }));

let root;
afterEach(async () => {
  if (root) await act(async () => root.unmount());
  root = null;
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
  delete globalThis.IS_REACT_ACT_ENVIRONMENT;
});

describe('Wrapped hydration', () => {
  it('hydrates server controls and text without a client mismatch', async () => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    vi.stubGlobal('requestAnimationFrame', () => 1);
    vi.stubGlobal('cancelAnimationFrame', () => {});
    const node = document.createElement('div');
    node.innerHTML = renderToString(React.createElement(WrappedExperience));
    document.body.appendChild(node);
    const errors = [];
    await act(async () => {
      root = hydrateRoot(node, React.createElement(WrappedExperience), { onRecoverableError: (error) => errors.push(error) });
    });
    expect(errors).toEqual([]);
    expect([...node.querySelectorAll('.w-controls button')].map((button) => button.getAttribute('aria-label'))).toEqual([
      'Previous chapter', 'Next chapter', 'Share or download this story card',
    ]);
    expect(node.querySelector('.w-opening h1').textContent).toBe('EVERYTHINGSTARTSSOMEWHERE.');
  });
});
