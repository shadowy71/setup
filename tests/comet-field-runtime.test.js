// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

const navState = vi.hoisted(() => ({ path: '/home' }));
vi.mock('next/navigation', () => ({ usePathname: () => navState.path }));

import { ACTIVE_TRAILS, BackgroundBeams } from '@/components/atmosphere/BackgroundBeams';
import { getBeamLut, pointAtLength } from '@/lib/atmosphere/beam-geometry';

let root;
let container;
let originalIO;

afterEach(async () => {
  if (root) {
    await act(async () => root.unmount());
  }
  container?.remove();
  root = null;
  container = null;
  if (originalIO !== undefined) {
    window.IntersectionObserver = originalIO;
    originalIO = undefined;
  }
  Object.defineProperty(document, 'hidden', { configurable: true, value: false });
  vi.restoreAllMocks();
  delete globalThis.IS_REACT_ACT_ENVIRONMENT;
});

describe('CometField runtime loop & parking', () => {
  it('waits for IntersectionObserver intersection, advances along LUT via rAF, parks on timetable/hidden/reduced-motion, and cleans up', async () => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    navState.path = '/home';
    originalIO = window.IntersectionObserver;

    let ioCallback = null;
    const observeSpy = vi.fn();
    const disconnectSpy = vi.fn();
    window.IntersectionObserver = vi.fn(function MockIO(cb) {
      ioCallback = cb;
      this.observe = observeSpy;
      this.disconnect = disconnectSpy;
    });

    let reduceMatches = false;
    const mediaListeners = new Set();
    window.matchMedia = vi.fn(() => ({
      get matches() {
        return reduceMatches;
      },
      addEventListener: (_type, fn) => mediaListeners.add(fn),
      removeEventListener: (_type, fn) => mediaListeners.delete(fn),
    }));

    let nextId = 1;
    const pendingFrames = new Map();
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((fn) => {
      const id = nextId++;
      pendingFrames.set(id, fn);
      return id;
    });
    const cancelSpy = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
      pendingFrames.delete(id);
    });

    const stepFrame = (timestamp) => {
      const entry = pendingFrames.entries().next().value;
      if (!entry) return false;
      const [id, fn] = entry;
      pendingFrames.delete(id);
      fn(timestamp);
      return true;
    };

    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => root.render(React.createElement(BackgroundBeams)));

    const cometsGroup = container.querySelector('.background-beams__comets');
    cometsGroup.style.display = 'inline';
    expect(observeSpy).toHaveBeenCalledWith(cometsGroup);
    // Before IntersectionObserver confirms onScreen, rAF must not run.
    expect(pendingFrames.size).toBe(0);

    // Intersection starts the rAF loop.
    await act(async () => {
      ioCallback([{ target: cometsGroup, isIntersecting: true }]);
    });
    expect(pendingFrames.size).toBe(1);

    const core0 = container.querySelector('[data-comet-root="0"] .background-beams__comet-core');
    const initialTransform = core0.getAttribute('transform');

    // First frame establishes baseline timestamp; subsequent frames advance elapsed time.
    stepFrame(1000);
    stepFrame(1040);
    stepFrame(1080);
    const movedTransform = core0.getAttribute('transform');
    expect(movedTransform).not.toBe(initialTransform);

    // Verify moved position sits on beam 0's LUT.
    const match = movedTransform.match(/translate\(([-\d.]+) ([-\d.]+)\)/);
    expect(match).toBeTruthy();
    const lut = getBeamLut(ACTIVE_TRAILS[0].index);
    const expected = pointAtLength(
      lut,
      ((0.08 + Math.abs(Number.parseFloat(ACTIVE_TRAILS[0].delay))) /
        Number.parseFloat(ACTIVE_TRAILS[0].dur)) *
        lut.length,
    );
    expect(Number(match[1])).toBeCloseTo(expected.x, 1);
    expect(Number(match[2])).toBeCloseTo(expected.y, 1);

    // Off-screen stops the loop.
    await act(async () => {
      ioCallback([{ target: cometsGroup, isIntersecting: false }]);
    });
    expect(cancelSpy).toHaveBeenCalled();
    expect(pendingFrames.size).toBe(0);

    // Back on screen resumes.
    await act(async () => {
      ioCallback([{ target: cometsGroup, isIntersecting: true }]);
    });
    expect(pendingFrames.size).toBe(1);

    // Timetable route sets display:none -> route change parks rAF even if IO stays intersecting.
    cometsGroup.style.display = 'none';
    await act(async () => {
      navState.path = '/timetable';
      root.render(React.createElement(BackgroundBeams));
    });
    expect(pendingFrames.size).toBe(0);

    // Leaving timetable restores display:inline -> route change resumes rAF without resetting phase.
    cometsGroup.style.display = 'inline';
    await act(async () => {
      navState.path = '/home';
      root.render(React.createElement(BackgroundBeams));
    });
    expect(pendingFrames.size).toBe(1);
    stepFrame(5000);
    const resumedTransform = core0.getAttribute('transform');
    expect(resumedTransform).toBe(movedTransform);
    stepFrame(5040);
    expect(core0.getAttribute('transform')).not.toBe(movedTransform);

    // Hidden tab parks rAF; visible resumes.
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(pendingFrames.size).toBe(0);
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(pendingFrames.size).toBe(1);

    // Reduced motion parks rAF.
    reduceMatches = true;
    for (const listener of mediaListeners) listener({ matches: true });
    expect(pendingFrames.size).toBe(0);
    reduceMatches = false;
    for (const listener of mediaListeners) listener({ matches: false });
    expect(pendingFrames.size).toBe(1);

    // Unmount disconnects observer and removes media listener.
    await act(async () => root.unmount());
    root = null;
    expect(disconnectSpy).toHaveBeenCalledTimes(1);
    expect(mediaListeners.size).toBe(0);
    expect(pendingFrames.size).toBe(0);
  });
});
