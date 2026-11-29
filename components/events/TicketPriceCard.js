// From Uiverse.io by emmanuelh-dev - https://uiverse.io/emmanuelh-dev/orange-cougar-98
// MIT License, Copyright (c) emmanuelh-dev (Emmanuel Hernandez)
import styles from './TicketPriceCard.module.css';

export function TicketPriceCard({ pricePaise, isPreview = false }) {
  return <div className={`${styles.card} flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-4 sm:p-5`}>
    <div><h3 className="text-base font-semibold tracking-tight">Event fee</h3><p className="mt-1 text-sm text-muted">{isPreview ? 'Referral preview · final price is checked at registration' : 'Per participant · referral discounts may apply'}</p></div>
    <p className="whitespace-nowrap"><span className="text-3xl font-light tracking-tight">{pricePaise ? `₹${(pricePaise / 100).toFixed(2)}` : 'Free'}</span><span className="text-sm font-medium text-muted"> / person</span></p>
  </div>;
}
