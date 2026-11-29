'use server';
import { getActiveUser } from '@/lib/auth/session';
import { getServerClient } from '@/lib/supabase/server';
import { UUID_REGEX } from '@/lib/constants';
import { errors, fromPostgresError, toActionError } from '@/lib/errors';
export async function checkInEventTicket(eventId, credential) {
  try {
    const user = await getActiveUser(); if (!user?.profile) throw errors.unauthenticated();
    if (!UUID_REGEX.test(String(eventId)) || !/^cp1_[0-9a-f]{64}$/.test(String(credential))) throw errors.validation('Invalid ticket code.');
    const db=await getServerClient(); const { data,error }=await db.rpc('check_in_event_ticket',{p_event:eventId,p_credential:credential});
    if(error) throw fromPostgresError(error);
    if(!data?.[0]) throw errors.internal();
    return { ok:true, result:data[0] };
  } catch(error) { return toActionError(error,'Check-in failed.'); }
}
