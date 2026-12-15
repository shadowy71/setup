/** Coalesce dock pointer updates and read every geometry before writing styles. */
export function createDockMotion({ requestFrame, cancelFrame }) {
  let frame = null;
  let panel = null;
  let pointerY = 0;

  const reset = (target) => {
    target?.querySelectorAll('[data-dock-item]').forEach((item) => item.style.removeProperty('--dock-scale'));
  };
  const cancel = () => {
    if (frame !== null) cancelFrame(frame);
    frame = null;
  };
  const flush = () => {
    frame = null;
    if (!panel) return;
    // Reading after each write forces a synchronous layout for the next item.
    // Keep the original distance curve, but collect all positions in one pass.
    const items = Array.from(panel.querySelectorAll('[data-dock-item]'));
    const scales = items.map((item) => {
      const rect = item.getBoundingClientRect();
      const influence = Math.max(0, 1 - Math.abs(pointerY - (rect.top + rect.height / 2)) / 105);
      return (1 + 0.26 * influence).toFixed(3);
    });
    items.forEach((item, index) => {
      if (item.style.getPropertyValue('--dock-scale') !== scales[index]) item.style.setProperty('--dock-scale', scales[index]);
    });
  };
  return {
    move(target, clientY, pointerType) {
      if (pointerType === 'touch') return;
      panel = target;
      pointerY = clientY;
      if (frame === null) frame = requestFrame(flush);
    },
    leave(target) {
      cancel();
      reset(target);
      panel = null;
    },
    dispose() {
      cancel();
      panel = null;
    },
  };
}
