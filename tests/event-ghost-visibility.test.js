import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('embedded event ghost', () => {
  it('keeps the ghost in a dedicated, unobscured scene with a close, centered camera', () => {
    const styles = readFileSync('components/events/GhostTicketForm.module.css', 'utf8');
    const form = readFileSync('components/events/GhostTicketForm.js', 'utf8');
    const scene = readFileSync('components/atmosphere/ghost/createGhostScene.js', 'utf8');
    expect(form).toContain('placement="event"');
    expect(styles).toMatch(/\.ghost\s*\{[^}]*height:\s*180px/);
    expect(styles).toMatch(/\.content\s*\{[^}]*padding:\s*190px/);
    expect(styles).not.toMatch(/\.content\s*\{[^}]*background:/);
    expect(styles).toContain('.login-ghost-fallback');
    expect(scene).toContain("placement === 'event' ? 6 : 20");
    expect(scene).toContain("placement === 'event' ? 0 : pointer.x");
  });
});
