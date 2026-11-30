import { EventGallery } from '@/components/campus/EventGallery';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth/session';
import { getServerClient } from '@/lib/supabase/server';
import { UUID_REGEX, EVENT_CATEGORIES, EVENT_STATUS } from '@/lib/constants';
import { PageHeader, Notice } from '@/components/ui';
import { ActionForm } from '@/components/forms/ActionForm';
import { saveEvent, saveEventDetails } from '@/lib/actions/campus';
import { EventAccess } from '@/components/events/EventAccess';
import { EventQuestionsEditor } from '@/components/events/EventQuestionsEditor';
import { saveTicketSettings, saveExternalTicketEligibility, saveEventFormLayout } from '@/lib/actions/event-tickets';
import { Card } from '@/components/ui';
export const metadata = { title: 'Edit event' };
export default async function EditEvent({ params }) {
  const { id } = await params; if (!UUID_REGEX.test(id)) notFound();
  const user = await requireUser();
  const db = await getServerClient();
  const { data: allowed, error: accessError } = await db.rpc('has_event_permission', { p_event: id, p_permission: 'edit_event' });
  if (accessError || !allowed) notFound();
  const { data: event, error } = await db.from('events').select('id,title,description,starts_on,ends_on,start_time,end_time,location,organizer,registration_info,registration_url,club_id,capacity,category,show_attendees,status,is_official,created_by').eq('id', id).maybeSingle();
  if (error || !event) notFound();
  const isOwner = event.created_by === user.profile.id || user.roles.includes('super_admin');
  const { data: ticketSettings, error: ticketSettingsError } = isOwner ? await db.from('event_ticket_settings').select('registration_open,deadline,capacity,price_paise,external_price_paise,allow_external,custom_questions,form_layout').eq('event_id', id).maybeSingle() : { data: null, error: null };
  const questionLock = isOwner && ticketSettings ? await db.rpc('event_questions_locked', { p_event: id }) : { data: null, error: null };
  return <div className="flex flex-col gap-4">
    <PageHeader title="Edit event" back={{ href: `/campus/events/${id}`, label: 'Event' }} />
    {!event.is_official ? <Notice tone="neutral">This is a student-organized event. Editing it does not make it official.</Notice> : null}
    {isOwner ? <EventGallery postId={id} manage username={user.profile.username} /> : null}
    <ActionForm action={isOwner ? saveEvent : saveEventDetails} hidden={{ id, club_id: event.club_id || '' }} resetOnSuccess={false} cancelHref={`/campus/events/${id}`} fields={[
      { name: 'title', label: 'Title', required: true, maxLength: 140, defaultValue: event.title },
      { name: 'description', label: 'Description', type: 'textarea', required: true, maxLength: 2000, defaultValue: event.description },
      { name: 'category', label: 'Category', type: 'select', options: EVENT_CATEGORIES, defaultValue: event.category || '' },
      { name: 'starts_on', label: 'Date', type: 'date', required: true, defaultValue: event.starts_on },
      { name: 'ends_on', label: 'Ends on', type: 'date', defaultValue: event.ends_on || '' },
      { name: 'start_time', label: 'Start time', type: 'time', defaultValue: event.start_time?.slice(0, 5) || '' },
      { name: 'end_time', label: 'End time', type: 'time', defaultValue: event.end_time?.slice(0, 5) || '' },
      { name: 'location', label: 'Location', required: true, maxLength: 140, defaultValue: event.location },
      { name: 'organizer', label: 'Organizer', maxLength: 120, defaultValue: event.organizer || '' },
      ...(isOwner ? [{ name: 'capacity', label: 'Capacity', type: 'number', min: 1, max: 100000, defaultValue: event.capacity ?? '' }] : []),
      { name: 'registration_info', label: 'Registration details', type: 'textarea', maxLength: 500, defaultValue: event.registration_info || '' },
      { name: 'registration_url', label: 'Registration link', defaultValue: event.registration_url || '' },
      ...(isOwner ? [{ name: 'status', label: 'Status', type: 'select', options: EVENT_STATUS.map((value) => ({ value, label: value })), defaultValue: event.status }] : []),
    ]} />
    {isOwner ? <Card className="flex flex-col gap-3 p-4">
      <h2 className="font-semibold">Ticket registration settings</h2>
      <p className="text-sm text-muted">Separate from RSVPs. Paid tickets require verified test-mode payment.</p>
      {ticketSettingsError ? <Notice tone="warning">Ticket settings could not be loaded.</Notice> : <ActionForm action={saveTicketSettings} hidden={{ event_id: id }} submitLabel="Save ticket settings" resetOnSuccess={false} fields={[
        { name: 'registration_open', label: 'Open ticket registration', type: 'checkbox', defaultChecked: ticketSettings?.registration_open ?? false },
        { name: 'capacity', label: 'Ticket capacity (optional)', type: 'number', min: 1, max: 100000, step: '1', defaultValue: ticketSettings?.capacity ?? '' },
        { name: 'price_paise', label: 'PCCOE price in paise (100 paise = ₹1)', type: 'number', min: 0, max: 100000000, step: '1', required: true, defaultValue: ticketSettings?.price_paise ?? 0 },
        { name: 'external_price_paise', label: 'External visitor price in paise (optional)', hint: 'Leave blank to use the PCCOE price. Enter 0 for a free ticket.', type: 'number', min: 0, max: 100000000, step: '1', defaultValue: ticketSettings?.external_price_paise ?? '' },
        { name: 'deadline', label: 'Registration deadline (optional)', hint: 'Include timezone, e.g. 2027-01-01T18:00+05:30.', defaultValue: ticketSettings?.deadline ? new Date(ticketSettings.deadline).toISOString().replace('.000Z', 'Z') : '' },
      ]} />}
      {!ticketSettingsError ? <ActionForm action={saveExternalTicketEligibility} hidden={{ event_id: id }} submitLabel="Save participant eligibility" resetOnSuccess={false} fields={[
        { name: 'allow_external', label: 'Allow verified external visitor accounts', type: 'checkbox', defaultChecked: ticketSettings?.allow_external ?? false },
      ]} /> : null}
    </Card> : null}
    {isOwner && ticketSettings && !ticketSettingsError ? <Card className="flex flex-col gap-3 p-4"><h2 className="font-semibold">Registration form layout</h2><p className="text-sm text-muted">Choose the classic form or the guided ghost experience. This changes presentation only; questions and privacy remain the same.</p><ActionForm action={saveEventFormLayout} hidden={{ event_id: id }} submitLabel="Save layout" resetOnSuccess={false} fields={[
      { name: 'form_layout', label: 'Layout', type: 'select', defaultValue: ticketSettings.form_layout || 'classic', options: [{ value: 'classic', label: 'Classic form' }, { value: 'ghost', label: 'Guided ghost' }] },
    ]} /></Card> : null}
    {isOwner ? <EventQuestionsEditor eventId={id} initialQuestions={ticketSettings?.custom_questions || []} locked={Boolean(questionLock.data)} unavailable={Boolean(ticketSettingsError || questionLock.error || !ticketSettings)} /> : null}
    {isOwner ? <EventAccess db={db} eventId={id} /> : null}
  </div>;
}
