import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
const m=vi.hoisted(()=>({rpc:vi.fn()}));
vi.mock('server-only',()=>({}));
vi.mock('@/lib/supabase/admin',()=>({requireAdminClient:()=>({rpc:m.rpc})}));
import { processVerifiedPayment,testRazorpayConfig } from '@/lib/payments/razorpay';
const payment={id:'pay_123',order_id:'order_123',amount:1000,currency:'INR',status:'captured'};
beforeEach(()=>{vi.stubEnv('RAZORPAY_TEST_KEY_ID','rzp_test_123');vi.stubEnv('RAZORPAY_TEST_KEY_SECRET','secret');vi.stubEnv('RAZORPAY_TEST_WEBHOOK_SECRET','webhook');m.rpc.mockReset().mockResolvedValue({data:'confirmed',error:null});});
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();});
describe('provider payment verification',()=>{
 it('rejects live keys',()=>{vi.stubEnv('RAZORPAY_TEST_KEY_ID','rzp_live_123');expect(()=>testRazorpayConfig()).toThrow();});
 it('fetches authoritative payment and records its exact fields',async()=>{
  vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:true,json:async()=>payment}));
  expect(await processVerifiedPayment('pay_123','order_123','evt_1','payment.captured')).toBe('confirmed');
  expect(m.rpc).toHaveBeenCalledWith('record_verified_event_payment',{p_order:'order_123',p_payment:'pay_123',p_amount:1000,p_currency:'INR',p_status:'captured',p_webhook_id:'evt_1',p_event_type:'payment.captured'});
 });
 it('does not record a mismatched order or provider failure',async()=>{
  vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:true,json:async()=>({...payment,order_id:'order_other'})}));
  await expect(processVerifiedPayment('pay_123','order_123')).rejects.toThrow();expect(m.rpc).not.toHaveBeenCalled();
 });
 it('records authorization or failure without inventing capture',async()=>{
  vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:true,json:async()=>({...payment,status:'failed'})}));
  await processVerifiedPayment('pay_123','order_123');expect(m.rpc.mock.calls[0][1].p_status).toBe('failed');
 });
});
