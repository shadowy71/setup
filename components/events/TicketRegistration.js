import { ActionForm } from '@/components/forms/ActionForm';
import { Card, LinkButton, Notice } from '@/components/ui';
import { TicketCountdown } from '@/components/events/TicketCountdown';
import { cancelEventTicket } from '@/lib/actions/event-tickets';
import { TicketPayment } from '@/components/events/TicketPayment';
import { TicketRegistrationForm } from '@/components/events/TicketRegistrationForm';
import { TicketPriceCard } from '@/components/events/TicketPriceCard';
import { TicketRegistrationSummary } from '@/components/events/TicketRegistrationSummary';

export function TicketRegistration({ eventId, eventTitle, settings, ticket, accountType, paymentEnabled, profile }) {
  if (!settings) return null;
  const participantPrice = accountType === 'visitor' ? (settings.external_price_paise ?? settings.price_paise) : settings.price_paise;
  return <Card className="flex flex-col gap-3 p-4">
    <h2 className="font-semibold">Ticket registration</h2>
    <p className="text-sm text-muted">{settings.allow_external ? 'PCCOE students and verified visitors' : 'PCCOE accounts only'} · {settings.capacity ? `${settings.capacity} ticket places` : 'No ticket capacity limit'}{settings.deadline ? ` · Deadline ${new Date(settings.deadline).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST` : ''}</p>
    {(!ticket || ticket.status === 'expired') && (!settings.registration_open || (accountType !== 'student' && !(accountType === 'visitor' && settings.allow_external))) ? <TicketPriceCard pricePaise={participantPrice} /> : null}
    <Notice tone="neutral">Tickets and RSVPs are separate. Visitors must have a verified email and completed profile. Paid registrations are confirmed only after verified payment.</Notice>
    {ticket && ticket.status !== 'expired' ? <>
      <TicketRegistrationSummary ticket={ticket} />
      {ticket.status === 'pending_payment' ? <><p className="text-sm text-muted">Pending payment, not a confirmed ticket.</p>{paymentEnabled ? <TicketPayment eventId={eventId} ticketId={ticket.id} eventTitle={eventTitle} /> : <p className="text-sm text-muted">Test payment is not configured.</p>}<TicketCountdown expiresAt={ticket.expires_at} eventId={eventId} registrationOpen={settings.registration_open} pricePaise={participantPrice} layout={settings.form_layout} questions={settings.custom_questions || []} profile={profile} /></> : <div className="flex flex-col items-start gap-3"><p className="text-sm">{ticket.final_price_paise === 0 ? 'Confirmed free ticket.' : 'Payment verified; ticket confirmed.'}</p><LinkButton href={`/campus/events/${eventId}/passes/${ticket.id}`} variant="sheen" iconRight="arrowUpRight">View event pass</LinkButton></div>}
      <TicketRegistrationForm eventId={eventId} ticket={ticket} profile={profile} layout={settings.form_layout} questions={settings.custom_questions || []} />
      {ticket.status === 'confirmed' && ticket.final_price_paise > 0 ? <p className="text-sm text-muted">For paid ticket cancellation, contact the event organizer.</p> : <ActionForm compact action={cancelEventTicket} hidden={{ ticket_id: ticket.id, event_id: eventId }} submitLabel="Cancel registration" successMessage="Registration cancelled." resetOnSuccess={false} fields={[]} />}
    </> : <>{ticket?.status === 'expired' ? <p className="text-sm" role="status">Your reservation expired. Its place and referral use were released; you can try registering again.</p> : null}{accountType !== 'student' && !(accountType === 'visitor' && settings.allow_external) ? <p className="text-sm text-muted">Only eligible PCCOE student accounts can register for this event.</p> : settings.registration_open ? <TicketRegistrationForm eventId={eventId} profile={profile} pricePaise={participantPrice} layout={settings.form_layout} questions={settings.custom_questions || []} /> : <p className="text-sm text-muted">Ticket registration is closed.</p>}</>}
  </Card>;
}
