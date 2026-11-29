import { createHmac } from 'node:crypto';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { verifyCheckoutSignature, verifyHmac } from '@/lib/payments/razorpay-crypto';
const mock=vi.hoisted(()=>({process:vi.fn()}));
vi.mock('@/lib/payments/razorpay',()=>({testRazorpayConfig:()=>({webhookSecret:'webhook_secret'}),processVerifiedPayment:mock.process}));
import { POST } from '@/app/api/payments/razorpay/webhook/route';
const sign=(secret,body)=>createHmac('sha256',secret).update(body).digest('hex');
const body=JSON.stringify({event:'payment.captured',payload:{payment:{entity:{id:'pay_ABC',order_id:'order_ABC'}}}});
const request=(data=body,signature=sign('webhook_secret',data))=>new Request('https://example.com/api/payments/razorpay/webhook',{method:'POST',headers:{'x-razorpay-signature':signature,'x-razorpay-event-id':'event_ABC'},body:data});
beforeEach(()=>{vi.clearAllMocks();mock.process.mockResolvedValue('confirmed');});
describe('Razorpay verification',()=>{
 it('checks checkout HMAC with the server-stored order',()=>{
  const sig=sign('api_secret','order_ABC|pay_ABC');expect(verifyCheckoutSignature('api_secret','order_ABC','pay_ABC',sig)).toBe(true);
  expect(verifyCheckoutSignature('api_secret','order_OTHER','pay_ABC',sig)).toBe(false);expect(verifyCheckoutSignature('api_secret','order_ABC','pay_ABC','a'.repeat(64))).toBe(false);
 });
 it('checks raw webhook bytes without parsing first',()=>{
  const sig=sign('webhook_secret',body);expect(verifyHmac('webhook_secret',Buffer.from(body),sig)).toBe(true);
  expect(verifyHmac('webhook_secret',Buffer.from(body+' '),sig)).toBe(false);
 });
 it('rejects invalid webhook signatures before processing',async()=>{
  expect((await POST(request(body,'0'.repeat(64)))).status).toBe(401);expect(mock.process).not.toHaveBeenCalled();
 });
 it('forwards authenticated references and only acknowledges after processing',async()=>{
  expect((await POST(request())).status).toBe(200);
  expect(mock.process).toHaveBeenCalledWith('pay_ABC','order_ABC','event_ABC','payment.captured');
  mock.process.mockRejectedValueOnce(new Error('db unavailable'));expect((await POST(request())).status).toBe(503);
 });
 it('acknowledges durable duplicate outcomes',async()=>{mock.process.mockResolvedValue('duplicate');expect((await POST(request())).status).toBe(200);});
});
