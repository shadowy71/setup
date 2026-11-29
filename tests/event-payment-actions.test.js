import { beforeEach, describe, expect, it, vi } from 'vitest';
const m=vi.hoisted(()=>({user:vi.fn(),client:vi.fn(),admin:vi.fn(),request:vi.fn(),process:vi.fn(),signature:vi.fn(),revalidate:vi.fn()}));
vi.mock('next/cache',()=>({revalidatePath:m.revalidate}));
vi.mock('@/lib/auth/session',()=>({getActiveUser:m.user}));
vi.mock('@/lib/supabase/server',()=>({getServerClient:m.client}));
vi.mock('@/lib/supabase/admin',()=>({requireAdminClient:m.admin}));
vi.mock('@/lib/payments/razorpay',()=>({testRazorpayConfig:()=>({keyId:'rzp_test_ID',keySecret:'secret'}),razorpayRequest:m.request,processVerifiedPayment:m.process}));
vi.mock('@/lib/payments/razorpay-crypto',()=>({verifyCheckoutSignature:m.signature}));
import { beginEventPayment,verifyEventPayment } from '@/lib/actions/event-payments';
const event='77000000-0000-4000-b000-000000000001',ticket='77000000-0000-4000-c000-000000000001',actor='77000000-0000-4000-a000-000000000001';
let rpc;
beforeEach(()=>{
 vi.clearAllMocks();m.user.mockResolvedValue({profile:{id:actor}});
 const own={select(){return this;},eq(){return this;},maybeSingle:vi.fn().mockResolvedValue({data:{id:ticket,user_id:actor},error:null})};m.client.mockResolvedValue({from:()=>own});
 rpc=vi.fn().mockImplementation(name=>name==='prepare_event_payment'?{data:[{attempt_id:ticket,receipt:'receipt',amount_paise:1200,order_id:null,creator:true}],error:null}:{data:true,error:null});
 const attempts={select(){return this;},eq(){return this;},maybeSingle:vi.fn().mockResolvedValue({data:{order_id:'order_Stored'},error:null})};
 m.admin.mockReturnValue({rpc,from:()=>attempts});m.request.mockResolvedValue({id:'order_Stored',amount:1200,currency:'INR',receipt:'receipt'});m.signature.mockReturnValue(true);m.process.mockResolvedValue('confirmed');
});
describe('event payment actions',()=>{
 it('creates server-priced INR order and binds it before exposing it',async()=>{
  const result=await beginEventPayment(event,ticket);expect(result.ok).toBe(true);
  expect(m.request).toHaveBeenCalledWith('/orders',{amount:1200,currency:'INR',receipt:'receipt',partial_payment:false});
  expect(rpc).toHaveBeenCalledWith('bind_event_payment_order',expect.objectContaining({p_order:'order_Stored',p_amount:1200}));
 });
 it('does not retry an ambiguous create',async()=>{
  rpc.mockResolvedValueOnce({data:[{attempt_id:ticket,receipt:'receipt',amount_paise:1200,order_id:null,creator:false}],error:null});
  expect((await beginEventPayment(event,ticket)).ok).toBe(false);expect(m.request).not.toHaveBeenCalled();
 });
 it('requires stored-order signature before provider fetch',async()=>{
  m.signature.mockReturnValueOnce(false);expect((await verifyEventPayment(event,ticket,'pay_123','bad')).ok).toBe(false);expect(m.process).not.toHaveBeenCalled();
  expect((await verifyEventPayment(event,ticket,'pay_123','sig')).outcome).toBe('confirmed');
  expect(m.signature).toHaveBeenCalledWith('secret','order_Stored','pay_123','sig');expect(m.process).toHaveBeenCalledWith('pay_123','order_Stored');
 });
 it('fails closed for anonymous users',async()=>{m.user.mockResolvedValue(null);expect((await beginEventPayment(event,ticket)).ok).toBe(false);expect(m.request).not.toHaveBeenCalled();});
});
