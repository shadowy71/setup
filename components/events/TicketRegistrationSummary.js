const money = (paise) => `₹${(paise / 100).toFixed(2)}`;

export function TicketRegistrationSummary({ ticket }) {
  return <div className="grid gap-3 sm:grid-cols-2">
    <section className="rounded-2xl border border-line bg-surface p-4" aria-label="Registration status">
      <p className="text-2xs font-semibold uppercase tracking-wider text-muted">Registration status</p>
      <p className="mt-2 text-lg font-semibold capitalize">{ticket.status.replaceAll('_', ' ')}</p>
      <p className="mt-2 break-all text-2xs text-muted">Registration ID: {ticket.id}</p>
    </section>
    <TicketPriceBreakdown original={ticket.original_price_paise} discount={ticket.discount_paise} payable={ticket.final_price_paise} />
  </div>;
}

export function TicketPriceBreakdown({ original, discount, payable }) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-4" aria-label="Ticket price breakdown">
      <p className="text-2xs font-semibold uppercase tracking-wider text-muted">Price breakdown</p>
      <dl className="mt-2 space-y-1.5 text-sm">
        <div className="flex justify-between gap-3"><dt className="text-muted">Original</dt><dd>{money(original)}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-muted">Discount</dt><dd>{money(discount)}</dd></div>
        <div className="flex justify-between gap-3 border-t border-line pt-2 font-semibold"><dt>Payable</dt><dd>{money(payable)}</dd></div>
      </dl>
    </section>
  );
}
