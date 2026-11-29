import { beforeEach, describe, expect, it, vi } from 'vitest';
const m = vi.hoisted(() => ({ user: vi.fn(), client: vi.fn(), revalidate: vi.fn() }));
vi.mock('next/cache', () => ({ revalidatePath: m.revalidate }));
vi.mock('@/lib/auth/session', () => ({ getActiveUser: m.user }));
vi.mock('@/lib/supabase/server', () => ({ getServerClient: m.client }));
import { saveEventReferral } from '@/lib/actions/event-referrals';
const event = '86000000-0000-4000-b000-000000000001';
const referral = '86000000-0000-4000-c000-000000000001';
function form(values = {}) {
  const f = new FormData();
  for (const [key,value] of Object.entries({ event_id:event, discount_type:'none', discount_value:'0', eligible_participants:'both', per_participant_limit:'1', active:'on', ...values })) f.set(key,value);
  return f;
}
let rpc;
beforeEach(() => { vi.clearAllMocks(); m.user.mockResolvedValue({ profile:{id:event} }); rpc=vi.fn().mockResolvedValue({data:referral,error:null}); m.client.mockResolvedValue({rpc}); });
describe('referral configuration actions', () => {
  it('generates a random code server-side for a new code', async () => {
    expect((await saveEventReferral(form())).ok).toBe(true);
    expect(rpc).toHaveBeenCalledWith('save_event_referral_code', expect.objectContaining({p_event:event,p_id:null,p_code:expect.stringMatching(/^CP[A-F0-9]{12}$/)}));
  });
  it('rejects invalid discounts and ambiguous expiry before database access', async () => {
    expect((await saveEventReferral(form({discount_type:'percentage',discount_value:'101'}))).ok).toBe(false);
    expect((await saveEventReferral(form({discount_type:'fixed',discount_value:'1.5'}))).ok).toBe(false);
    expect((await saveEventReferral(form({valid_until:'2027-01-01T10:00'}))).ok).toBe(false);
    expect(m.client).not.toHaveBeenCalled();
  });
  it('submits normalized values to the event-scoped RPC', async () => {
    expect((await saveEventReferral(form({id:referral,code:'  SAVE_15 ',discount_type:'percentage',discount_value:'15',valid_until:'2027-01-31T18:00+05:30'}))).ok).toBe(true);
    expect(rpc).toHaveBeenCalledWith('save_event_referral_code',expect.objectContaining({p_event:event,p_id:referral,p_code:'SAVE_15',p_discount_value:15,p_valid_until:'2027-01-31T12:30:00.000Z'}));
  });
  it('fails closed when the database denies access', async () => {
    rpc.mockResolvedValue({data:null,error:{code:'42501'}});
    expect((await saveEventReferral(form({code:'SAVE'}))).ok).toBe(false);
    expect(m.revalidate).not.toHaveBeenCalled();
  });
});
