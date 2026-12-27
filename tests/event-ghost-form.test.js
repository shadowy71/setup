// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ run: vi.fn(), preview: vi.fn() }));
vi.mock('@/lib/forms', () => ({ useFormAction: () => ({ run: mocks.run, pending: false, error: null, success: false }) }));
vi.mock('@/lib/actions/event-tickets', () => ({ previewTicketPrice: mocks.preview, registerEventTicket: vi.fn(), updateTicketAnswers: vi.fn() }));
import { TicketRegistrationForm } from '@/components/events/TicketRegistrationForm';
let node; let root;
async function mount(props = {}) { await act(async () => { root = createRoot(node); root.render(React.createElement(TicketRegistrationForm, { layout: 'ghost', eventId: 'event', profile: { display_name: 'Asha', account_type: 'student' }, pricePaise: 2000, questions: [{ id: 'q_12345678', label: 'Tracks', type: 'multiple', required: true, options: ['Art', 'Tech'] }], ...props })); }); }
async function submit() { await act(async () => node.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))); }
async function clickText(text) { await act(async () => [...node.querySelectorAll('button')].find((x) => x.textContent.includes(text)).click()); }
async function type(value) { const input = node.querySelector('input'); await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value); input.dispatchEvent(new Event('input', { bubbles: true })); }); }
beforeEach(() => { globalThis.IS_REACT_ACT_ENVIRONMENT = true; node = document.createElement('div'); document.body.appendChild(node); mocks.run.mockClear(); mocks.preview.mockReset(); vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} }); });
afterEach(async () => { if (root) await act(async () => root.unmount()); root = null; node.remove(); vi.unstubAllGlobals(); delete globalThis.IS_REACT_ACT_ENVIRONMENT; });
describe('guided registration', () => {
  it('validates steps, preserves answers on back, applies a coupon and submits only on confirmation', async () => {
    await mount(); expect(node.textContent).toContain('STEP 1 OF 6'); expect(node.querySelector('.login-ghost-layer')).toBeNull();
    await submit(); expect(node.textContent).toContain('Which college'); await submit(); expect(node.textContent).toContain('Anything else'); await submit();
    expect(node.textContent).toContain('Tracks'); await submit(); expect(node.textContent).toContain('Please answer this required question.'); expect(mocks.run).not.toHaveBeenCalled();
    await act(async () => node.querySelector('input[type="checkbox"]').click()); await submit();
    expect(node.textContent).toContain('Have a coupon code?'); await type('SAVE10'); await submit(); expect(node.textContent).toContain('Apply the coupon');
    mocks.preview.mockResolvedValue({ ok: true, preview: { original_price_paise: 2000, discount_paise: 1000, final_price_paise: 1000 } });
    await clickText('Apply Coupon'); expect(mocks.preview).toHaveBeenCalledWith('event', 'SAVE10');
    await act(async () => node.querySelector('button[aria-label="Back"]').click()); expect(node.querySelector('input[type="checkbox"]').checked).toBe(true); await submit(); await submit();
    expect(node.textContent).toContain('Ready to review?'); expect(node.textContent).toContain('₹10.00'); expect(mocks.run).not.toHaveBeenCalled();
    await submit(); expect(mocks.run).toHaveBeenCalledTimes(1); const data = mocks.run.mock.calls[0][0];
    expect(data.get('name')).toBe('Asha'); expect(data.get('college')).toBe('PCCOE'); expect(data.get('referral')).toBe('SAVE10'); expect(JSON.parse(data.get('custom_answers'))).toEqual({ q_12345678: ['Art'] });
  });
  it('supports editing an existing ticket without coupon or changing the ticket identity', async () => {
    await mount({ ticket: { id: 'ticket', registration_answers: { name: 'Person', college: 'College', note: '' }, custom_answers: { q_12345678: ['Tech'] } } });
    expect(node.textContent).toContain('Your registration details'); await clickText('Edit registration details');
    await submit(); await submit(); await submit(); await submit(); expect(node.textContent).toContain('Ready to review?'); expect(node.textContent).not.toContain('Apply Coupon');
    await submit(); expect(mocks.run.mock.calls[0][0].get('ticket_id')).toBe('ticket');
  });
});
