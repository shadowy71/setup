// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import TimetableLive from '@/components/timetable/TimetableLive';
import { getDivisionTimetable } from '@/lib/timetable';

let root, node, scroll;
beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-10-23T04:35:00Z'));
  vi.stubGlobal('requestAnimationFrame', (callback) => setTimeout(callback, 16));
  vi.stubGlobal('cancelAnimationFrame', (id) => clearTimeout(id));
  scroll = vi.fn();
  Element.prototype.scrollIntoView = scroll;
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ top: 1200, bottom: 1300 });
  node = document.createElement('div'); document.body.appendChild(node); root = createRoot(node);
});
afterEach(async () => {
  if (root) await act(async () => root.unmount());
  node.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers();
  delete Element.prototype.scrollIntoView;
  delete globalThis.IS_REACT_ACT_ENVIRONMENT;
});
async function render() {
  const timetable = getDivisionTimetable('O');
  await act(async () => root.render(React.createElement(TimetableLive, {
    ...timetable, initialDay: 'Friday', initialNow: '2026-10-23T04:35:00Z',
  })));
}
describe('timetable session scrolling', () => {
  it('auto-scrolls to the current session even after a tap and offers a manual jump', async () => {
    await render();
    window.dispatchEvent(new Event('pointerdown'));
    await act(async () => vi.advanceTimersByTime(50));
    expect(scroll).toHaveBeenCalledTimes(1);
    expect(node.querySelector('[data-state="now"]')).not.toBeNull();
    const button = [...node.querySelectorAll('button')].find((el) => el.textContent.includes('Jump to current class'));
    expect(button).toBeTruthy();
    await act(async () => button.click());
    expect(scroll).toHaveBeenCalledTimes(2);
  });
  it('respects deliberate scrolling, but keeps the jump available', async () => {
    await render();
    window.dispatchEvent(new Event('touchmove'));
    await act(async () => vi.advanceTimersByTime(50));
    expect(scroll).not.toHaveBeenCalled();
    await act(async () => [...node.querySelectorAll('button')].find((el) => el.textContent.includes('Jump to current class')).click());
    expect(scroll).toHaveBeenCalledTimes(1);
  });
});
