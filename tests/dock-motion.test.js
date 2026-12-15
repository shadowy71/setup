import { describe, expect, it, vi } from 'vitest';
import { createDockMotion } from '@/lib/navigation/dock-motion';

function setup() {
  let nextFrame = 0;
  const frames = new Map();
  const order = [];
  const requestFrame = vi.fn((fn) => { const id = ++nextFrame; frames.set(id, fn); return id; });
  const cancelFrame = vi.fn((id) => frames.delete(id));
  const items = [0, 50, 100].map((top) => {
    let scale = '';
    return {
      getBoundingClientRect: vi.fn(() => { order.push('read'); return { top, height: 50 }; }),
      style: {
        getPropertyValue: () => scale,
        setProperty: vi.fn((_, value) => { order.push('write'); scale = value; }),
        removeProperty: vi.fn(() => { scale = ''; }),
      },
    };
  });
  const panel = { querySelectorAll: vi.fn(() => items) };
  const controller = createDockMotion({ requestFrame, cancelFrame });
  const flush = () => { const callbacks = [...frames.values()]; frames.clear(); callbacks.forEach((fn) => fn()); };
  return { controller, items, order, panel, flush, requestFrame, cancelFrame, frames };
}

describe('collapsed dock pointer scheduling', () => {
  it('coalesces pointer moves, preserves the magnification curve, and batches reads before writes', () => {
    const { controller, panel, flush, requestFrame, order, items } = setup();
    controller.move(panel, 20, 'mouse');
    controller.move(panel, 75, 'mouse');
    expect(requestFrame).toHaveBeenCalledTimes(1);
    expect(order).toEqual([]);
    flush();
    expect(order).toEqual(['read', 'read', 'read', 'write', 'write', 'write']);
    expect(items[0].style.setProperty).toHaveBeenCalledWith('--dock-scale', '1.136');
    expect(items[1].style.setProperty).toHaveBeenCalledWith('--dock-scale', '1.260');
    expect(items[2].style.setProperty).toHaveBeenCalledWith('--dock-scale', '1.136');
    controller.move(panel, 75, 'mouse'); flush();
    expect(items[1].style.setProperty).toHaveBeenCalledTimes(1);
  });
  it('cancels pending work and resets every item on pointer leave', () => {
    const { controller, panel, items, flush, cancelFrame } = setup();
    controller.move(panel, 75, 'mouse');
    controller.leave(panel);
    expect(cancelFrame).toHaveBeenCalledOnce();
    flush();
    expect(items[0].getBoundingClientRect).not.toHaveBeenCalled();
    for (const item of items) expect(item.style.removeProperty).toHaveBeenCalledWith('--dock-scale');
  });
  it('does not animate touch pointers and cancels on unmount', () => {
    const active = setup();
    active.controller.move(active.panel, 50, 'touch');
    expect(active.requestFrame).not.toHaveBeenCalled();
    active.controller.move(active.panel, 50, 'pen');
    active.controller.dispose();
    expect(active.cancelFrame).toHaveBeenCalledOnce();
    expect(active.frames.size).toBe(0);
  });
});
