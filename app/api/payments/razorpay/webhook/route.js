import { verifyHmac } from '@/lib/payments/razorpay-crypto';
import { processVerifiedPayment, testRazorpayConfig } from '@/lib/payments/razorpay';
export const runtime='nodejs';
export async function POST(request) {
  try {
    const config=testRazorpayConfig();
    const length=Number(request.headers.get('content-length')||0); if(length>131072) return new Response('Too large',{status:413});
    if(!request.body) return new Response('Missing body',{status:400});
    const reader=request.body.getReader(); const chunks=[]; let size=0;
    while(true) { const {done,value}=await reader.read(); if(done) break; size+=value.length; if(size>131072) { await reader.cancel(); return new Response('Too large',{status:413}); } chunks.push(value); }
    const raw=Buffer.concat(chunks.map(chunk=>Buffer.from(chunk)));
    if(!verifyHmac(config.webhookSecret,raw,request.headers.get('x-razorpay-signature'))) return new Response('Invalid signature',{status:401});
    const eventId=request.headers.get('x-razorpay-event-id'); if(!eventId||eventId.length>200) return new Response('Invalid event',{status:400});
    const payload=JSON.parse(raw.toString('utf8'));
    if(!['payment.authorized','payment.captured','payment.failed','order.paid'].includes(payload.event)) return new Response('Unsupported event',{status:400});
    const payment=payload.payload?.payment?.entity;
    if(!payment?.id||!payment?.order_id) return new Response('Missing payment',{status:400});
    await processVerifiedPayment(payment.id,payment.order_id,eventId,payload.event);
    return new Response('Accepted',{status:200});
  } catch { return new Response('Unable to process event',{status:503}); }
}
