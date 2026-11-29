import { getServerClient } from '@/lib/supabase/server';
import { UUID_REGEX } from '@/lib/constants';
import { participantCsv } from '@/lib/events/participant-csv';

export const runtime = 'nodejs';
export async function POST(request, { params }) {
  const { id } = await params;
  if (!UUID_REGEX.test(id)) return new Response('Not found', { status: 404 });
  // Require a same-origin browser form submission; do not expose a GET endpoint
  // that third-party sites can trigger as an unwanted audited export.
  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  try {
    if (!origin || !host || new URL(origin).host !== host || !['https:', 'http:'].includes(new URL(origin).protocol)) return new Response('Forbidden', { status: 403 });
  } catch { return new Response('Forbidden', { status: 403 }); }
  const db = await getServerClient();
  if (!db) return new Response('Service unavailable', { status: 503 });
  const { data: auth, error: authError } = await db.auth.getUser();
  if (authError || !auth?.user) return new Response('Unauthorized', { status: 401 });
  const { data, error } = await db.rpc('export_event_participants', { p_event: id });
  if (error) return new Response(error.code === '42501' ? 'Not permitted' : 'Export unavailable. Please try again or contact an administrator.', { status: error.code === '42501' ? 403 : 503, headers: { 'Cache-Control': 'private, no-store' } });
  if (!Array.isArray(data)) return new Response('Export unavailable', { status: 503, headers: { 'Cache-Control': 'private, no-store' } });
  return new Response(participantCsv(data), { headers: {
    'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="event-${id}-participants.csv"`,
    'Cache-Control': 'private, no-store, max-age=0', 'X-Content-Type-Options': 'nosniff',
  } });
}
