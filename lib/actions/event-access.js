'use server';

import { revalidatePath } from 'next/cache';
import { getActiveUser } from '@/lib/auth/session';
import { getServerClient } from '@/lib/supabase/server';
import { UUID_REGEX } from '@/lib/constants';
import { errors, fromPostgresError, toActionError } from '@/lib/errors';
import { EVENT_PERMISSIONS } from '@/lib/events-permissions';

export async function setEventRsvpAccess(formData) {
  try {
    const user = await getActiveUser();
    if (!user?.profile) throw errors.unauthenticated();
    const event = String(formData.get('event_id') || '');
    const username = String(formData.get('username') || '').trim().toLowerCase();
    const operation = String(formData.get('operation') || '');
    if (!UUID_REGEX.test(event) || !username || username.length > 40 || !['grant', 'revoke'].includes(operation)) {
      throw errors.validation('Enter a valid Campus+ username and choose an action.');
    }
    const db = await getServerClient();
    const { error } = await db.rpc('set_event_rsvp_access', {
      p_event: event, p_username: username, p_grant: operation === 'grant',
    });
    if (error) throw fromPostgresError(error);
    revalidatePath(`/campus/events/${event}/registrations`);
    return { ok: true };
  } catch (error) {
    return toActionError(error, 'Could not change access.');
  }
}

export async function setEventPermission(formData) {
  try {
    const user = await getActiveUser();
    if (!user?.profile) throw errors.unauthenticated();
    const event = String(formData.get('event_id') || '');
    const username = String(formData.get('username') || '').trim().toLowerCase();
    const permission = String(formData.get('permission') || '');
    const operation = String(formData.get('operation') || '');
    if (!UUID_REGEX.test(event) || !username || username.length > 40 ||
      !EVENT_PERMISSIONS.some(([key]) => key === permission) || !['grant', 'revoke'].includes(operation)) {
      throw errors.validation('Check the username, permission and action.');
    }
    const db = await getServerClient();
    const { error } = await db.rpc('set_event_permission', {
      p_event: event, p_username: username, p_permission: permission, p_grant: operation === 'grant',
    });
    if (error) throw fromPostgresError(error);
    revalidatePath(`/campus/events/${event}/edit`);
    revalidatePath(`/campus/events/${event}/registrations`);
    return { ok: true };
  } catch (error) {
    return toActionError(error, 'Could not change event access.');
  }
}

export async function manageEventRsvp(formData) {
  try {
    const user = await getActiveUser();
    if (!user?.profile) throw errors.unauthenticated();
    const event = String(formData.get('event_id') || '');
    const registration = String(formData.get('registration_id') || '');
    const status = String(formData.get('status') || '');
    if (!UUID_REGEX.test(event) || !UUID_REGEX.test(registration) || !['going', 'interested', 'not_going'].includes(status)) {
      throw errors.validation('Choose a valid RSVP status.');
    }
    const db = await getServerClient();
    const { error } = await db.rpc('manage_event_rsvp', { p_event: event, p_registration: registration, p_status: status });
    if (error) throw fromPostgresError(error);
    revalidatePath(`/campus/events/${event}/registrations`);
    return { ok: true };
  } catch (error) { return toActionError(error, 'Could not update this RSVP.'); }
}

export async function searchEventPermissionUsers(event, query) {
  try {
    const user = await getActiveUser();
    if (!user?.profile) throw errors.unauthenticated();
    const text = typeof query === 'string' ? query.trim().toLowerCase() : '';
    if (!UUID_REGEX.test(event || '') || !/^[a-z0-9_]{3,40}$/.test(text)) {
      throw errors.validation('Enter at least three username characters.');
    }
    const db = await getServerClient();
    const { data, error } = await db.rpc('search_event_permission_users', { p_event: event, p_query: text });
    if (error) throw fromPostgresError(error);
    return { ok: true, users: data || [] };
  } catch (error) { return toActionError(error, 'Could not search users.'); }
}

export async function setEventPermissionById(event, recipient, permission, grant) {
  try {
    const user = await getActiveUser();
    if (!user?.profile) throw errors.unauthenticated();
    if (!UUID_REGEX.test(event || '') || !UUID_REGEX.test(recipient || '') ||
      !EVENT_PERMISSIONS.some(([key]) => key === permission) || typeof grant !== 'boolean') {
      throw errors.validation('Choose a valid user and permission.');
    }
    const db = await getServerClient();
    const { error } = await db.rpc('set_event_permission_by_id', {
      p_event: event, p_user: recipient, p_permission: permission, p_grant: grant,
    });
    if (error) throw fromPostgresError(error);
    revalidatePath(`/campus/events/${event}/edit`);
    revalidatePath(`/campus/events/${event}/registrations`);
    return { ok: true };
  } catch (error) { return toActionError(error, 'Could not change event access.'); }
}
