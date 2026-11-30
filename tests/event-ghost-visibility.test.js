import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('guided registration presentation', () => {
  it('has no decorative ghost or large empty illustration space', () => {
    const styles = readFileSync('components/events/GhostTicketForm.module.css', 'utf8');
    const form = readFileSync('components/events/GhostTicketForm.js', 'utf8');
    expect(form).not.toContain('GhostScene');
    expect(styles).not.toContain('.login-ghost-fallback');
    expect(styles).not.toMatch(/padding:\s*190px/);
    expect(form).toContain('Registration progress');
  });
});
