'use server';
import { revalidatePath } from 'next/cache';
import { getActiveUser } from '@/lib/auth/session';
import { getServerClient } from '@/lib/supabase/server';
import { requireAdminClient } from '@/lib/supabase/admin';
import { UUID_REGEX } from '@/lib/constants';
import { testRazorpayConfig,razorpayRequest,processVerifiedPayment } from '@/lib/payments/razorpay';
import { verifyCheckoutSignature } from '@/lib/payments/razorpay-crypto';

async function ownTicket(eventId,ticketId) {
  const user=await getActiveUser(); if(!user?.profile || !UUID_REGEX.test(eventId) || !UUID_REGEX.test(ticketId)) throw new Error('Not permitted');
  const db=await getServerClient(); const {data,error}=await db.from('ticket_registrations').select('id,event_id,user_id').eq('id',ticketId).eq('event_id',eventId).eq('user_id',user.profile.id).maybeSingle();
  if(error||!data) throw new Error('Not permitted'); return user;
}
export async function beginEventPayment(eventId,ticketId) {
  try {
    const {keyId}=testRazorpayConfig(); const user=await ownTicket(eventId,ticketId); const admin=requireAdminClient();
    const prepared=await admin.rpc('prepare_event_payment',{p_ticket:ticketId,p_actor:user.profile.id});
    if(prepared.error || !prepared.data?.[0]) throw new Error('Reservation unavailable');
    const attempt=prepared.data[0]; let order=attempt.order_id;
    if(attempt.creator) {
      const created=await razorpayRequest('/orders',{amount:attempt.amount_paise,currency:'INR',receipt:attempt.receipt,partial_payment:false});
      if(!/^order_[A-Za-z0-9]+$/.test(created.id||'') || created.amount!==attempt.amount_paise || created.currency!=='INR' || created.receipt!==attempt.receipt) throw new Error('Order mismatch');
      const bound=await admin.rpc('bind_event_payment_order',{p_attempt:attempt.attempt_id,p_order:created.id,p_amount:created.amount,p_receipt:created.receipt});
      if(bound.error || !bound.data) throw new Error('Reservation unavailable');
      order=created.id;
    }
    if(!order) return {ok:false,error:'Order creation is being reconciled. Contact the event organizer before retrying.'};
    return {ok:true,keyId,orderId:order,amount:attempt.amount_paise};
  } catch { return {ok:false,error:'Unable to start payment. Check your reservation or contact the event organizer.'}; }
}
export async function verifyEventPayment(eventId,ticketId,paymentId,signature) {
  try {
    const config=testRazorpayConfig(); await ownTicket(eventId,ticketId); const admin=requireAdminClient();
    const {data,error}=await admin.from('event_payment_attempts').select('order_id').eq('ticket_id',ticketId).eq('event_id',eventId).maybeSingle();
    if(error||!data?.order_id || !verifyCheckoutSignature(config.keySecret,data.order_id,paymentId,signature)) throw new Error('Invalid verification');
    const outcome=await processVerifiedPayment(paymentId,data.order_id);
    revalidatePath(`/campus/events/${eventId}`);
    return {ok:true,outcome};
  } catch { return {ok:false,error:'Payment could not be verified. If money was deducted, contact the event organizer.'}; }
}
export async function markPaymentReviewed(formData) {
  try {
    const user=await getActiveUser(); const eventId=String(formData.get('event_id')||'');const paymentId=String(formData.get('payment_id')||'');
    if(!user?.profile || !UUID_REGEX.test(eventId) || !/^pay_[A-Za-z0-9]+$/.test(paymentId)) throw new Error('Invalid request');
    const db=await getServerClient(); const {error}=await db.rpc('mark_event_payment_reviewed',{p_event:eventId,p_payment:paymentId});
    if(error) throw new Error('Not permitted'); revalidatePath(`/campus/events/${eventId}/payments`); return {ok:true};
  } catch { return {ok:false,error:'Unable to mark this exception reviewed.'}; }
}
