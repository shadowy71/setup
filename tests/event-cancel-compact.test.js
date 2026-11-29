import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('event cancellation control', () => {
  it('opts only ticket cancellation into the compact form without changing its action', () => {
    const ticket = readFileSync('components/events/TicketRegistration.js', 'utf8');
    expect(ticket).toContain('<ActionForm compact action={cancelEventTicket}');
    expect(ticket).toContain('ticket_id: ticket.id, event_id: eventId');
    expect(ticket).toContain("ticket.status === 'confirmed' && ticket.final_price_paise > 0");
  });
  it('keeps regular forms unchanged and uses the accessible small secondary control for compact forms', () => {
    const form = readFileSync('components/forms/ActionForm.js', 'utf8');
    expect(form).toContain('compact = false');
    expect(form).toContain("size={compact ? 'sm' : 'md'}");
    expect(form).toContain("variant={compact ? 'secondary' : 'primary'}");
    expect(form).toContain('loading={pending}');
  });
});
