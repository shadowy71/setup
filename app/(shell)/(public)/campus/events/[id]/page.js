import { EventGallery } from '@/components/campus/EventGallery';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/session';
import { getServerClient } from '@/lib/supabase/server';
import { can, toActor } from '@/lib/permissions/authorization';
import { getEvent, getCommunityById } from '@/lib/data/campus';
import { getPublicEventById, getPublicClubIdentityById } from '@/lib/data/public';
import { UUID_REGEX, ROUTES } from '@/lib/constants';
import { eventMetadata, eventSchema, breadcrumbs, noindexMetadata } from '@/lib/seo';
import JsonLd from '@/components/seo/JsonLd';
import { listPublishedEvents } from '@/lib/data/public-cache';
import { eventStartMs, upcomingRelatedEvents } from '@/lib/discovery/public';
import { eventCalendar } from '@/lib/discovery/calendar';
import Countdown from '@/components/discovery/Countdown';
import { ContentCard } from '@/components/content/ContentCard';
import { readIntent } from '@/lib/auth/return-to';
import { PageHeader, Badge, Notice, Card, StaffDot } from '@/components/ui';
import { IdentityLine } from '@/components/identity/IdentityLine';
import { testRazorpayConfig } from '@/lib/payments/razorpay';
import { TicketRegistration } from '@/components/events/TicketRegistration';
import { EventReviewActions, EventWithdrawAction } from '@/components/campus/EventSubmissionActions';
import { categoryLabel } from '@/components/campus/eventMeta';
import { MessageButton } from '@/components/social/MessageButton';
import { ReportDialog } from '@/components/social/ReportDialog';
import { ExternalLink } from '@/components/content/ExternalLink';
import { LinkifiedText } from '@/components/content/LinkifiedText';
import { GuestActionPrompt, IntentNotice } from '@/components/auth/GuestActionPrompt';
import { ShareButton } from '@/components/social/ShareButton';
import { formatDate, formatTime } from '@/lib/utils';

/**
 * Metadata uses ONLY the anonymous published-event projection. A draft that a
 * staff member or its submitter can view must never put its title into an OG
 * card, a canonical URL or a search result for a URL anyone can open.
 */
export async function generateMetadata({ params }) {
  const { id } = await params;
  if (!UUID_REGEX.test(id)) return noindexMetadata('Event not found');
  const { item } = await getPublicEventById(id);
  if (!item || item.status !== 'published') return noindexMetadata('Event');
  const { item: club } = item.club_id ? await getPublicClubIdentityById(item.club_id) : { item: null };
  return eventMetadata(item, club?.kind === 'club' && club?.visibility === 'public' && club?.status === 'published' ? club : null);
}

/**
 * Event detail at `/campus/events/<id>` (spec §30, public discovery).
 *
 * The base record comes from the cached anonymous projection and is pinned to
 * `status = 'published'` plus the `anon` column allow-list. Guest-visible
 * fields are title, description, dates, timings, location, organizer text,
 * official/student status, the linked public club (`/c/<slug>`) and the two
 * intentionally public registration fields. Attachments are shown only to signed-in viewers through their session-authorized endpoint.
 *
 * Organizer profile lookup, staff review queues,
 * personal submissions and report controls are fetched and rendered only for a
 * signed-in Campus+ profile with the existing scoped permissions. A guest gets
 * a sign-in prompt that returns to this exact event.
 */
export default async function EventPage({ params, searchParams }) {
  const { id } = await params;
  if (!UUID_REGEX.test(id)) notFound();
  const intent = readIntent(await searchParams);

  // The anonymous projection and session lookup are independent. The private
  // event read and permission checks still wait for authenticated identity.
  const [publicResult, user] = await Promise.all([getPublicEventById(id), getCurrentUser()]);
  const viewer = user?.profile ? user : null;
  const supabase = viewer ? await getServerClient() : null;
  const actor = viewer ? toActor(viewer) : null;

  // A failed read is not a missing record; never answer it with a cached 404.
  if (publicResult.unavailable && !viewer) {
    return (
      <div className="flex flex-col gap-3">
        <PageHeader title="Event temporarily unavailable" back={{ href: '/campus/events', label: 'Events' }} />
        <Notice tone="warning" icon="flag">This event could not be read right now. Please try again in a moment.</Notice>
      </div>
    );
  }

  let event = publicResult.item;
  if (viewer && supabase) {
    const full = await getEvent(supabase, id);
    if (full) event = full;
  }
  if (!event) notFound();

  const isStaff = viewer ? can(actor, 'manage_events') || can(actor, 'moderate_all') : false;
  const isCreator = viewer ? event.created_by === viewer.profile.id : false;
  const [access, editAccess, teamAccess, dashboardAccess, referralAccess, checkinAccess, paymentsAccess] = viewer && supabase ? await Promise.all([
    supabase.rpc('can_view_event_rsvps', { p_event: event.id }),
    supabase.rpc('has_event_permission', { p_event: event.id, p_permission: 'edit_event' }),
    supabase.rpc('is_event_team_member', { p_event: event.id }),
    supabase.rpc('has_event_permission', { p_event: event.id, p_permission: 'view_dashboard' }),
    supabase.rpc('has_event_permission', { p_event: event.id, p_permission: 'manage_referrals' }),
    supabase.rpc('has_event_permission', { p_event: event.id, p_permission: 'manage_checkin' }),
    supabase.rpc('has_event_permission', { p_event: event.id, p_permission: 'view_payments' }),
  ]) : [null, null, null, null, null, null, null];
  const canViewPayments = !paymentsAccess?.error && paymentsAccess?.data === true;
  const canCheckIn = !checkinAccess?.error && checkinAccess?.data === true;
  const canViewRsvps = !access?.error && access?.data === true;
  const canManageReferrals = !referralAccess?.error && referralAccess?.data === true;
  const canViewDashboard = !dashboardAccess?.error && dashboardAccess?.data === true;
  const canEditEvent = !editAccess?.error && editAccess?.data === true;
  const isEventTeam = !teamAccess?.error && teamAccess?.data === true;
  // Drafts are visible to their submitter, staff reviewers, and assigned RSVP viewers.
  if (event.status !== 'published' && !isStaff && !isCreator && !isEventTeam) notFound();

  let paymentEnabled = false;
  try { testRazorpayConfig(); paymentEnabled = true; } catch {}
  const publicEvent = publicResult.item?.status === 'published' ? publicResult.item : null;
  // These reads do not depend on one another, but are deliberately started only
  // after the draft visibility check above. All private reads remain RLS scoped.
  const [ticketInfo, linkedClub, related] = await Promise.all([
    (async () => {
      if (!viewer || !supabase) return { ticketSettings: null, ticket: null, ticketUnavailable: false, organizerProfile: null };
      const [settingsResult, ticketResult, organizerResult] = await Promise.all([
        supabase.from('event_ticket_settings').select('registration_open,deadline,capacity,price_paise,external_price_paise,allow_external,custom_questions,form_layout').eq('event_id', event.id).maybeSingle(),
        supabase.from('ticket_registrations').select('id,status,expires_at,original_price_paise,discount_paise,final_price_paise,registration_answers,custom_answers').eq('event_id', event.id).eq('user_id', viewer.profile.id).in('status', ['confirmed', 'pending_payment', 'expired']).order('created_at', { ascending: false }).limit(1).maybeSingle(),
        event.organizer
          ? supabase.from('public_profiles').select('id, username, display_name, is_staff').eq('username', String(event.organizer).replace(/^@/, '').toLowerCase()).maybeSingle()
          : Promise.resolve({ data: null }),
      ]);
      return { ticketSettings: settingsResult.data, ticket: ticketResult.data, ticketUnavailable: Boolean(settingsResult.error || ticketResult.error), organizerProfile: organizerResult.data || null };
    })(),
    (async () => {
      if (!event.club_id) return null;
      const { item: publicClub } = await getPublicClubIdentityById(event.club_id);
      if (publicClub || !viewer || !supabase) return publicClub;
      const found = await getCommunityById(supabase, event.club_id);
      return found?.kind === 'club' ? found : null;
    })(),
    publicEvent ? listPublishedEvents({ limit: 100, upcoming: true }) : Promise.resolve({ items: [] }),
  ]);
  const { ticketSettings, ticket, ticketUnavailable, organizerProfile } = ticketInfo;
  const canonicalPath = ROUTES.event(id);
  const start = publicEvent ? eventStartMs(publicEvent) : null;
  const relatedEvents = upcomingRelatedEvents(related.items, id);

  return (
    <div className="flex flex-col gap-4">
      {publicResult.item?.status === 'published' ? <><JsonLd value={eventSchema(publicResult.item, linkedClub?.visibility === 'public' && linkedClub?.status === 'published' ? linkedClub : null)} /><JsonLd value={breadcrumbs([['Campus+', '/'], ['Events', '/campus/events'], [publicResult.item.title, ROUTES.event(id)]])} /></> : null}
      {intent && viewer && intent !== 'rsvp' ? <IntentNotice intent={intent} /> : null}

      <nav aria-label="Breadcrumb" className="text-2xs text-muted"><Link href="/" className="underline">Campus+</Link> / <Link href="/campus/events" className="underline">Events</Link> / <span aria-current="page">{event.title}</span></nav>
      <PageHeader
        title={event.title}
        description={[formatDate(event.starts_on), event.start_time ? formatTime(event.start_time) : null, event.location].filter(Boolean).join(' · ')}
        back={{ href: '/campus/events', label: 'Events' }}
        action={<ShareButton path={canonicalPath} label="Share event" title={event.title} />}
      />

      {start !== null || (publicEvent && eventCalendar(publicEvent)) ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {start !== null ? <Countdown startsAt={start} /> : null}
          {publicEvent && eventCalendar(publicEvent) ? <a href={`/api/public/event-calendar/${id}`} className="text-sm font-semibold underline underline-offset-2 hover:decoration-2" download>Add to calendar (.ics)</a> : null}
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        {event.is_official ? <Badge tone="accent">Official</Badge> : <Badge>Student-organized</Badge>}
        {event.status === 'published' ? <Badge>Published</Badge> : null}
        {viewer && event.status !== 'published' ? <Badge tone={event.status === 'draft' ? 'warning' : 'danger'}>{event.status === 'draft' ? 'In review' : event.status}</Badge> : null}
        {linkedClub ? <Link href={ROUTES.club(linkedClub.slug)} className="chip">Hosted by {linkedClub.name}</Link> : (event.club_id ? <Badge>Club event</Badge> : null)}
        {categoryLabel(event.category) ? <Badge>{categoryLabel(event.category)}</Badge> : null}
      </div>

      {/* Staff/creator-only review queues: never rendered or fetched for guests. */}
      {viewer && event.status === 'draft' && viewer.roles?.includes('super_admin') ? (
        <Card className="flex flex-col gap-2 p-4">
          <h2 className="text-sm font-semibold">Review this submission</h2>
          <p className="text-2xs text-muted">Only Super Admins can publish or decline submissions. Publishing keeps it labelled student-organized — never official.</p>
          <EventReviewActions eventId={event.id} />
        </Card>
      ) : null}

      {viewer && event.status === 'draft' && isCreator && !viewer.roles?.includes('super_admin') ? (
        <Card className="flex flex-col gap-2 p-4">
          <h2 className="text-sm font-semibold">Your submission is in review</h2>
          <p className="text-2xs text-muted">A Super Admin will publish or decline it. You can withdraw it any time before then.</p>
          <EventWithdrawAction eventId={event.id} />
        </Card>
      ) : null}

      <Card className="flex flex-col gap-3 p-4">
        {event.description ? (
          <p className="user-text whitespace-pre-wrap text-[0.9375rem] leading-relaxed"><LinkifiedText text={event.description} /></p>
        ) : null}
        <dl className="flex flex-wrap gap-x-6 gap-y-1.5 text-xs">
          <div className="inline-grid grid-cols-[max-content_auto] items-baseline gap-x-1.5"><dt className="text-muted">Starts</dt><dd className="font-medium text-ink">{[formatDate(event.starts_on), event.start_time ? formatTime(event.start_time) : null].filter(Boolean).join(' · ')}</dd></div>
          {event.ends_on ? <div className="inline-grid grid-cols-[max-content_auto] items-baseline gap-x-1.5"><dt className="text-muted">Ends</dt><dd className="font-medium text-ink">{formatDate(event.ends_on)}</dd></div> : null}
          {event.end_time ? <div className="inline-grid grid-cols-[max-content_auto] items-baseline gap-x-1.5"><dt className="text-muted">Until</dt><dd className="font-medium text-ink">{formatTime(event.end_time)}</dd></div> : null}
          {event.location ? <div className="inline-grid grid-cols-[max-content_auto] items-baseline gap-x-1.5"><dt className="text-muted">Venue</dt><dd className="font-medium text-ink">{event.location}</dd></div> : null}
          {event.organizer ? <div className="inline-grid grid-cols-[max-content_auto] items-baseline gap-x-1.5"><dt className="text-muted">Organizer</dt><dd className="font-medium text-ink">{event.organizer}</dd></div> : null}
          {event.capacity ? <div className="inline-grid grid-cols-[max-content_auto] items-baseline gap-x-1.5"><dt className="text-muted">Capacity</dt><dd className="font-medium text-ink">{event.capacity}</dd></div> : null}
        </dl>
        {event.registration_info ? <p className="user-text text-[0.8125rem] text-muted"><LinkifiedText text={event.registration_info} /></p> : null}
        {event.registration_url ? (
          <p className="text-[0.8125rem]">
            Registration:{' '}
            <ExternalLink url={event.registration_url} className="underline">{event.registration_url}</ExternalLink>
          </p>
        ) : null}
      </Card>

      {(canManageReferrals || canCheckIn || canViewPayments || canViewDashboard || canEditEvent || canViewRsvps) ? (
        <Card className="flex flex-wrap items-center gap-x-1 gap-y-2 p-2">
          <span className="px-2 text-2xs font-semibold uppercase tracking-wide text-muted">Organizer tools</span>
          <span className="h-5 w-px bg-line" aria-hidden="true" />
          {canEditEvent ? <Link href={`/campus/events/${id}/edit`} className="event-action">Edit event / team access</Link> : null}
          {canViewDashboard ? <Link href={`/campus/events/${id}/dashboard`} className="event-action">Event dashboard</Link> : null}
          {canViewRsvps ? <Link href={`/campus/events/${id}/registrations`} className="event-action">Manage participants</Link> : null}
          {canCheckIn ? <a href={`/campus/events/${id}/check-in`} className="event-action">Check in tickets</a> : null}
          {canManageReferrals ? <Link href={`/campus/events/${id}/referrals`} className="event-action">Referral codes</Link> : null}
          {canViewPayments ? <Link href={`/campus/events/${id}/payments`} className="event-action">View payments</Link> : null}
        </Card>
      ) : null}

      {ticketUnavailable ? <Notice tone="warning">Ticket registration information is temporarily unavailable.</Notice> : viewer && ticketSettings ? <TicketRegistration eventId={id} eventTitle={event.title} paymentEnabled={paymentEnabled} settings={{ ...ticketSettings, registration_open: ticketSettings.registration_open && event.status === 'published' }} ticket={ticket} accountType={viewer.accountType} profile={viewer.profile} /> : null}
      {viewer ? <EventGallery postId={id} manage={event.status === 'draft'} username={viewer.profile.username} /> : null}
      {!viewer ? <GuestActionPrompt title="Sign in to register" description="Sign in to check registration availability and eligibility for this event." next={canonicalPath} actionLabel="Sign in to continue" /> : null}

      {event.organizer ? (
        <Card className="flex flex-col gap-3 p-4">
          <h2 className="text-sm font-semibold">Organizer</h2>
          {viewer && organizerProfile ? (
            <>
              <IdentityLine
                username={organizerProfile.username}
                displayName={organizerProfile.display_name}
                isStaff={organizerProfile.is_staff}
                badge={organizerProfile.is_staff ? <StaffDot label="Campus+ staff" /> : null}
              />
              {organizerProfile.id !== viewer.profile.id ? (
                <MessageButton profileId={organizerProfile.id} label="Message the organizer" />
              ) : (
                <p className="text-2xs text-muted">This is your event.</p>
              )}
            </>
          ) : (
            <>
              <p className="text-[0.8125rem]">{event.organizer}</p>
            </>
          )}
        </Card>
      ) : null}

      {publicEvent ? <section className="flex flex-col gap-3" aria-label="Related events"><h2 className="text-sm font-semibold">Related events</h2>{relatedEvents.length ? relatedEvents.map((item) => <ContentCard key={item.id} href={ROUTES.event(item.id)} title={item.title} description={item.description} icon="calendar" badges={[{ label: formatDate(item.starts_on), tone: 'accent' }]} meta={[item.location]} />) : <p className="text-2xs text-muted">No other upcoming events are available right now.</p>}</section> : null}
      <div className="flex items-center justify-between">
        <Link href="/campus/events" className="text-2xs text-muted underline hover:text-ink">All events</Link>
        {viewer && can(actor, 'report_content') ? <ReportDialog targetType="event" targetRef={event.id} label="this event" /> : null}
      </div>

      <Notice tone="neutral" icon="shield">
        Only use the registration and payment options shown on Campus+. Never share your pass code publicly.
      </Notice>
    </div>
  );
}
