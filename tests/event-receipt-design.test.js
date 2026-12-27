import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TicketPriceCard } from '@/components/events/TicketPriceCard';
import { TicketRegistrationSummary } from '@/components/events/TicketRegistrationSummary';
import { PrintPassButton } from '@/components/events/PrintPassButton';

describe('event pass and fee design', () => {
  it('shows the real event fee per person and identifies referral previews', () => {
    const paid = renderToStaticMarkup(createElement(TicketPriceCard, { pricePaise: 12550, isPreview: true }));
    expect(paid).toContain('Event fee'); expect(paid).toContain('₹125.50'); expect(paid).toContain('/ person'); expect(paid).toContain('Referral preview');
    const free = renderToStaticMarkup(createElement(TicketPriceCard, { pricePaise: 0 }));
    expect(free).toContain('Free'); expect(free).toContain('/ person');
  });
  it('displays actual status and itemized ticket amounts in separate cards', () => {
    const markup = renderToStaticMarkup(createElement(TicketRegistrationSummary, { ticket: { id: 'example', status: 'pending_payment', original_price_paise: 10000, discount_paise: 2500, final_price_paise: 7500 } }));
    expect(markup).toContain('pending payment'); expect(markup).toContain('₹100.00'); expect(markup).toContain('₹25.00'); expect(markup).toContain('₹75.00');
    expect(markup).toContain('Registration status'); expect(markup).toContain('Price breakdown');
  });
  it('puts the fee inside registration after the fields and before the action buttons', () => {
    const form = readFileSync('components/events/TicketRegistrationForm.js', 'utf8');
    expect(form.indexOf('<TicketPriceBreakdown')).toBeGreaterThan(form.indexOf('ticket-referral-'));
    expect(form.indexOf('<TicketPriceBreakdown')).toBeLessThan(form.indexOf('<Button type="submit"'));
    expect(form).toContain('preview?.final_price_paise');
  });
  it('renders the confirmed acrylic pass (dark/silver split) with print button and private QR', () => {
    const button = renderToStaticMarkup(createElement(PrintPassButton));
    expect(button).toContain('Print or save pass');
    expect(readFileSync('components/events/PrintPassButton.js', 'utf8')).toContain('window.print');
    const css = readFileSync('components/events/pass-acrylic.css', 'utf8');
    expect(css).toContain('.apx-scene'); expect(css).toContain('.apx-pass'); expect(css).toContain('--apx-split: 46.5%'); expect(css).toContain('container-type: inline-size'); expect(css).toContain('cqw'); expect(css).toContain('.apx-qr'); expect(css).toContain('@media print');
    const acrylic = readFileSync('components/events/EventPassAcrylic.js', 'utf8');
    expect(acrylic).toContain('<EventQr dataUrl={qrDataUrl} />'); expect(acrylic).toContain('apx-qr__plate');
    const pass = readFileSync('app/(shell)/(app)/campus/events/[id]/passes/[ticket]/page.js', 'utf8');
    expect(pass).toContain("registration.data.status !== 'confirmed'"); expect(pass).toContain('<EventPassAcrylic'); expect(pass).toContain('<PrintPassButton />'); expect(pass).toContain('QRCode.toDataURL(pass.credential');
  });
  it('keeps the requested organizer sentence removed and styles the pass link as an action', () => {
    const page = readFileSync('app/(shell)/(public)/campus/events/[id]/page.js', 'utf8');
    expect(page).not.toContain('Sign in to contact the organizer through Campus+ messages.');
    const registration = readFileSync('components/events/TicketRegistration.js', 'utf8');
    expect(registration).toContain('<LinkButton'); expect(registration).toContain('View event pass');
  });
});
