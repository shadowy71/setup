import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
const read = (p) => readFileSync(p, 'utf8');
describe('event participant presentation', () => {
  it('removes legacy RSVP controls without removing participant management', () => {
    const detail = read('app/(shell)/(public)/campus/events/[id]/page.js');
    const listing = read('app/(shell)/(public)/campus/events/page.js');
    expect(detail).not.toContain('RsvpForm');
    expect(detail).not.toContain('getEventRsvp');
    expect(detail).toContain('Manage participants');
    expect(detail).toContain('Sign in to register');
    expect(listing).not.toContain('listMyRsvps');
    expect(listing).toContain('event-view-controls');
  });
  it('blends the guided form with semantic theme tokens', () => {
    const css = read('components/events/GhostTicketForm.module.css');
    expect(css).toContain('background: var(--color-paper-2)');
    expect(css).toContain('color: var(--color-ink)');
    expect(css).not.toContain('#121d29');
  });
});
