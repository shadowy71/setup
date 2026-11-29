import 'server-only';
import { requireAdminClient } from '@/lib/supabase/admin';

export function testRazorpayConfig() {
  const keyId=process.env.RAZORPAY_TEST_KEY_ID?.trim();
  const keySecret=process.env.RAZORPAY_TEST_KEY_SECRET?.trim();
  const webhookSecret=process.env.RAZORPAY_TEST_WEBHOOK_SECRET?.trim();
  if (!/^rzp_test_[A-Za-z0-9]+$/.test(keyId || '') || !keySecret || !webhookSecret) throw new Error('Razorpay test mode is not configured.');
  return {keyId,keySecret,webhookSecret};
}
export async function razorpayRequest(path, body) {
  const {keyId,keySecret}=testRazorpayConfig();
  const response=await fetch(`https://api.razorpay.com/v1${path}`,{
    method:body?'POST':'GET',headers:{Authorization:`Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`,'Content-Type':'application/json'},
    ...(body?{body:JSON.stringify(body)}:{}),cache:'no-store',signal:AbortSignal.timeout(12000),
  });
  if(!response.ok) throw new Error('Razorpay request failed');
  return response.json();
}
export async function processVerifiedPayment(paymentId, expectedOrder, eventId=null, eventType=null) {
  if (!/^pay_[A-Za-z0-9]+$/.test(paymentId || '') || !/^order_[A-Za-z0-9]+$/.test(expectedOrder || '')) throw new Error('Invalid payment reference');
  const payment=await razorpayRequest(`/payments/${encodeURIComponent(paymentId)}`);
  if(payment.id!==paymentId || payment.order_id!==expectedOrder || !Number.isInteger(payment.amount) || payment.amount<=0 || typeof payment.currency!=='string' || !['created','authorized','captured','failed'].includes(payment.status)) throw new Error('Payment verification failed');
  const db=requireAdminClient();
  const {data,error}=await db.rpc('record_verified_event_payment',{p_order:expectedOrder,p_payment:payment.id,p_amount:payment.amount,p_currency:payment.currency,p_status:payment.status,p_webhook_id:eventId,p_event_type:eventType});
  if(error) throw new Error('Payment persistence failed');
  return data;
}
