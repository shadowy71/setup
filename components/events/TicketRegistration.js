import Link from 'next/link';
import { ActionForm } from '@/components/forms/ActionForm';
import { Card, Notice } from '@/components/ui';
import { TicketCountdown } from '@/components/events/TicketCountdown';
import { cancelEventTicket } from '@/lib/actions/event-tickets';
import { TicketPayment } from '@/components/events/TicketPayment';
import { TicketRegistrationForm } from '@/components/events/TicketRegistrationForm';

const money = (paise) => `₹${(paise / 100).toFixed(2)}`;
export function TicketRegistration({ eventId, eventTitle, settings, ticket, accountType, paymentEnabled, profile }) {
  if (!settings) return null;
  return <Card className="flex flex-col gap-3 p-4">
    <h2 className="font-semibold">Ticket registration</h2>
    <p className="text-sm text-muted">{settings.allow_external ? 'PCCOE students and verified visitors' : 'PCCOE accounts only'} · {settings.price_paise ? money(settings.price_paise) : 'Free'} · {settings.capacity ? `${settings.capacity} ticket places` : 'No ticket capacity limit'}{settings.deadline ? ` · Deadline ${new Date(settings.deadline).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST` : ''}</p>
    <Notice tone="neutral">Tickets and RSVPs are separate. Visitors must have a verified email and completed profile. Paid registrations are confirmed only after verified payment.</Notice>
    {ticket && ticket.status !== 'expired' ? <>
      <p className="text-sm">Status: <strong>{ticket.status.replaceAll('_', ' ')}</strong> · Registration {ticket.id}</p>
      <p className="text-sm">Original {money(ticket.original_price_paise)} · Discount {money(ticket.discount_paise)} · Payable {money(ticket.final_price_paise)}</p>
      {ticket.status === 'pending_payment' ? <><p className="text-sm text-muted">Pending payment, not a confirmed ticket.</p>{paymentEnabled ? <TicketPayment eventId={eventId} ticketId={ticket.id} eventTitle={eventTitle} /> : <p className="text-sm text-muted">Test payment is not configured.</p>}<TicketCountdown expiresAt={ticket.expires_at} eventId={eventId} registrationOpen={settings.registration_open} /></> : <p className="text-sm">{ticket.final_price_paise === 0 ? 'Confirmed free ticket.' : 'Payment verified; ticket confirmed.'} <Link className="underline" href={`/campus/events/${eventId}/passes/${ticket.id}`}>View event pass</Link></p>}
      <TicketRegistrationForm eventId={eventId} ticket={ticket} profile={profile} />
      {ticket.status === 'confirmed' && ticket.final_price_paise > 0 ? <p className="text-sm text-muted">For paid ticket cancellation, contact the event organizer.</p> : <ActionForm action={cancelEventTicket} hidden={{ ticket_id: ticket.id, event_id: eventId }} submitLabel="Cancel registration" successMessage="Registration cancelled." resetOnSuccess={false} fields={[]} />}
    </> : <>{ticket?.status === 'expired' ? <p className="text-sm" role="status">Your reservation expired. Its place and referral use were released; you can try registering again.</p> : null}{accountType !== 'student' && !(accountType === 'visitor' && settings.allow_external) ? <p className="text-sm text-muted">Only eligible PCCOE student accounts can register for this event.</p> : settings.registration_open ? <TicketRegistrationForm eventId={eventId} profile={profile} /> : <p className="text-sm text-muted">Ticket registration is closed.</p>}</>}
  </Card>;
}
