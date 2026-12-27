// From Uiverse.io by dexter-st - https://uiverse.io/dexter-st/slippery-bird-76
// MIT License, Copyright (c) dexter-st
import Link from 'next/link';
import { EventQr } from '@/components/media/EventQr';
import { EventPassPrinter } from '@/components/events/EventPassPrinter';
import { notFound } from 'next/navigation';
import QRCode from 'qrcode';
import { requireUser } from '@/lib/auth/session';
import { getServerClient } from '@/lib/supabase/server';
import { UUID_REGEX } from '@/lib/constants';
import { Notice, PageHeader } from '@/components/ui';
import './pass.css';

export const metadata = { title: 'Event pass', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';
export default async function EventPass({ params }) {
  const { id, ticket } = await params;
  if (!UUID_REGEX.test(id) || !UUID_REGEX.test(ticket)) notFound();
  const user = await requireUser(); const db = await getServerClient();
  const [registration,event] = await Promise.all([
    db.from('ticket_registrations').select('id,status').eq('id', ticket).eq('event_id', id).eq('user_id', user.profile.id).maybeSingle(),
    db.from('events').select('title,starts_on,start_time,location').eq('id', id).maybeSingle(),
  ]);
  if (registration.error || !registration.data || event.error || !event.data) notFound();
  if (registration.data.status !== 'confirmed') return <div className="flex flex-col gap-4"><PageHeader title="Event pass" back={{ href: `/campus/events/${id}`, label: 'Event' }} /><Notice tone="warning">This registration is {registration.data.status.replaceAll('_', ' ')}. A valid pass is only available for confirmed registrations.</Notice></div>;
  const result = await db.rpc('get_own_event_pass', { p_event: id, p_ticket: ticket });
  if (result.error || !result.data?.[0]) return <Notice tone="warning">Your pass is unavailable. Refresh and try again.</Notice>;
  const pass = result.data[0];
  const qr = await QRCode.toDataURL(pass.credential, { errorCorrectionLevel: 'M', margin: 2, width: 300 });
  return <div className="flex flex-col gap-4"><PageHeader title="Your event pass" back={{ href: `/campus/events/${id}`, label: 'Event' }} />
    <EventPassPrinter><article className="event-pass" aria-label="Event admission pass">
      <div className="event-pass__holographic" aria-hidden="true" />
      <svg className="event-pass__filter" aria-hidden="true"><filter id="event-pass-bump"><feTurbulence result="noise" numOctaves="3" baseFrequency="0.7" type="fractalNoise" /><feSpecularLighting in="noise" result="specular" lightingColor="rgb(255,255,252)" specularExponent="25" specularConstant="0.8" surfaceScale="0.15"><fePointLight z="210" y="100" x="100" /></feSpecularLighting><feComposite result="noise2" operator="in" in="specular" in2="SourceGraphic" /><feBlend mode="screen" in2="noise2" in="SourceGraphic" /></filter></svg>
      <div className="event-pass__notes" aria-hidden="true">♪ ♪ ♪ ♪</div>
      <div className="event-pass__header" aria-hidden="true">TICKET <span>✁</span></div>
      <div className="event-pass__main"><p className="event-pass__eyebrow">CAMPUS+ · ADMISSION PASS</p><h2>{event.data.title}</h2><p className="event-pass__status">{pass.checked_in_at ? 'CHECKED IN' : 'CONFIRMED'}</p>
        <dl><div><dt>Attendee</dt><dd>{user.profile.display_name || user.profile.username}</dd></div><div><dt>Date</dt><dd>{event.data.starts_on}{event.data.start_time ? ` · ${event.data.start_time.slice(0, 5)}` : ''}</dd></div><div><dt>Venue</dt><dd>{event.data.location || 'See event details'}</dd></div></dl>
        <p className="event-pass__fine">Show this pass to authorized event staff. Keep your code private.</p></div>
      <div className="event-pass__stub"><span>SCAN FOR ENTRY</span><EventQr dataUrl={qr} /><p>Manual ticket code</p><code>{pass.credential}</code></div>
    </article></EventPassPrinter><Link className="underline text-sm" href={`/campus/events/${id}`}>Back to event</Link></div>;
}
