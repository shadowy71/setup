import { describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock('@/lib/actions/event-tickets', () => ({ saveEventQuestions: vi.fn(), previewTicketPrice: vi.fn(), registerEventTicket: vi.fn(), updateTicketAnswers: vi.fn(), cancelEventTicket: vi.fn() }));
import { TicketRegistration } from '@/components/events/TicketRegistration';
const settings = { registration_open: true, price_paise: 0, external_price_paise: 20000, allow_external: true, custom_questions: [] };
describe('college-specific price display', () => {
  it('shows the account-specific amount and falls back to the shared price', () => {
    const view = (accountType, config = settings) => renderToStaticMarkup(createElement(TicketRegistration, { eventId: 'event', settings: config, accountType, profile: {} }));
    expect(view('student')).toContain('₹0.00');
    expect(view('visitor')).toContain('₹200.00');
    expect(view('visitor', { ...settings, external_price_paise: null })).toContain('₹0.00');
  });
});
