import { describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock('@/lib/actions/event-tickets', () => ({ saveEventQuestions: vi.fn(), previewTicketPrice: vi.fn(), registerEventTicket: vi.fn(), updateTicketAnswers: vi.fn() }));
import { EventQuestionsEditor } from '@/components/events/EventQuestionsEditor';
import { TicketRegistrationForm } from '@/components/events/TicketRegistrationForm';

const questions = [
  { id: 'q_12345678', label: 'Department', type: 'short', required: true, min_length: 2, max_length: 100 },
  { id: 'q_87654321', label: 'Tracks', type: 'multiple', required: true, options: ['Art', 'Tech'] },
];
describe('event custom questions', () => {
  it('shows preset controls only while the event form is editable', () => {
    const open = renderToStaticMarkup(createElement(EventQuestionsEditor, { eventId: 'event', initialQuestions: questions }));
    expect(open).toContain('Add question'); expect(open).toContain('Department or branch'); expect(open).toContain('Save questions');
    const locked = renderToStaticMarkup(createElement(EventQuestionsEditor, { eventId: 'event', initialQuestions: questions, locked: true }));
    expect(locked).toContain('Questions are locked'); expect(locked).not.toContain('Save questions');
  });
  it('renders the chosen questions and preserves the price breakdown and coupon action', () => {
    const html = renderToStaticMarkup(createElement(TicketRegistrationForm, { eventId: 'event', pricePaise: 12500, questions }));
    expect(html).toContain('Department'); expect(html).toContain('Tracks'); expect(html).toContain('Art'); expect(html).toContain('Tech');
    expect(html).toContain('Apply Coupon'); expect(html).toContain('₹125.00'); expect(html).toContain('Price breakdown');
  });
});
