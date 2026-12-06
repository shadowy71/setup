// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock('@/lib/actions/auth', () => ({ completeOnboarding: vi.fn() }));
import { OnboardingForm } from '@/components/auth/OnboardingForm';
let node, root;
afterEach(async () => { if (root) await act(async () => root.unmount()); node?.remove(); localStorage.clear(); vi.unstubAllGlobals(); root = null; delete globalThis.IS_REACT_ACT_ENVIRONMENT; });
it('shows the institutional department note under First Year without changing its radio value', async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  window.matchMedia = vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  node = document.createElement('div'); document.body.appendChild(node); root = createRoot(node);
  await act(async () => root.render(React.createElement(OnboardingForm, { preview: true })));
  const year = [...node.querySelectorAll('.onboarding-demo-nav button')].find(button => button.textContent === 'Year');
  await act(async () => year.click());
  const radio = node.querySelector('input[value="First Year"]');
  expect(radio.closest('label').textContent).toContain('(Dept, of A.S.&H.)');
  expect(node.querySelectorAll('.onboarding-option__note')).toHaveLength(1);
  await act(async () => radio.click()); expect(radio.checked).toBe(true);
});
