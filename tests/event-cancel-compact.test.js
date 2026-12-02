import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('event cancellation control', () => {
  it('removes the participant cancellation button without deleting the backend action', () => {
    const ticket = readFileSync('components/events/TicketRegistration.js', 'utf8');
    expect(ticket).not.toContain('cancelEventTicket');
    expect(ticket).not.toContain('Cancel registration');
    expect(ticket).toContain('contact the event organizer');
    expect(readFileSync('lib/actions/event-tickets.js', 'utf8')).toContain('cancelEventTicket');
  });
  it('keeps regular forms unchanged and uses the accessible small secondary control for compact forms', () => {
    const form = readFileSync('components/forms/ActionForm.js', 'utf8');
    expect(form).toContain('compact = false');
    expect(form).toContain("size={compact ? 'sm' : 'md'}");
    expect(form).toContain("variant={compact ? 'secondary' : 'primary'}");
    expect(form).toContain('loading={pending}');
  });
});
