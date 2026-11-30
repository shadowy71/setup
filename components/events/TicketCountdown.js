'use client';
import { useEffect, useState } from 'react';
import { TicketRegistrationForm } from '@/components/events/TicketRegistrationForm';

export function TicketCountdown({ expiresAt, eventId, registrationOpen, pricePaise, questions, profile, layout }) {
  const [remaining, setRemaining] = useState(null);
  useEffect(() => {
    const tick = () => setRemaining(Math.max(0, Math.ceil((Date.parse(expiresAt) - Date.now()) / 1000)));
    tick(); const timer = setInterval(tick, 1000); return () => clearInterval(timer);
  }, [expiresAt]);
  if (remaining === null) return <p className="text-sm">Reservation expiry: {expiresAt}</p>;
  if (remaining === 0) return <div className="flex flex-col gap-2"><p className="text-sm" role="status">Reservation time elapsed. The database decides expiry; you can try registering again.</p>{registrationOpen ? <TicketRegistrationForm eventId={eventId} pricePaise={pricePaise} layout={layout} questions={questions} profile={profile} /> : null}</div>;
  return <p className="text-sm">Estimated time remaining: {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}. Database time is authoritative.</p>;
}
