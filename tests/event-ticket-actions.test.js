import { beforeEach, describe, expect, it, vi } from 'vitest';
const m=vi.hoisted(()=>({user:vi.fn(),client:vi.fn(),revalidate:vi.fn()}));
vi.mock('next/cache',()=>({revalidatePath:m.revalidate}));
vi.mock('@/lib/auth/session',()=>({getActiveUser:m.user}));
vi.mock('@/lib/supabase/server',()=>({getServerClient:m.client}));
import { registerEventTicket, updateTicketAnswers, cancelEventTicket, saveTicketSettings, saveEventFormLayout } from '@/lib/actions/event-tickets';
const event='85000000-0000-4000-b000-000000000001',ticket='85000000-0000-4000-c000-000000000001';
const form=(values)=>{const f=new FormData(); for(const [key,value] of Object.entries(values)) f.set(key,value); return f;};
let rpc;
beforeEach(()=>{vi.clearAllMocks();m.user.mockResolvedValue({profile:{id:event}});rpc=vi.fn().mockResolvedValue({data:ticket,error:null});m.client.mockResolvedValue({rpc});});
describe('ticket actions',()=>{
  it('only forwards event and normalized code, never client price or status',async()=>{
    expect((await registerEventTicket(form({event_id:event,referral:' Save15 ',name:' Demo ',college:' PCCOE ',note:' hello ',price:'0',status:'confirmed'}))).ok).toBe(true);
    expect(rpc).toHaveBeenCalledWith('register_event_ticket_questionnaire',{p_event:event,p_referral:'SAVE15',p_name:'Demo',p_college:'PCCOE',p_note:'hello',p_answers:{}});
  });
  it('refuses invalid code and propagates denied registration',async()=>{
    expect((await registerEventTicket(form({event_id:event,referral:'bad!'}))).ok).toBe(false);expect(rpc).not.toHaveBeenCalled();
    rpc.mockResolvedValueOnce({error:{code:'42501'}});expect((await registerEventTicket(form({event_id:event,name:'Demo',college:'PCCOE'}))).ok).toBe(false);
  });
  it('validates and updates only event-specific answers',async()=>{
    expect((await updateTicketAnswers(form({event_id:event,ticket_id:ticket,name:'Jane',college:'PCCOE',note:'Hi'}))).ok).toBe(true);
    expect(rpc).toHaveBeenCalledWith('update_event_questionnaire',{p_ticket:ticket,p_name:'Jane',p_college:'PCCOE',p_note:'Hi',p_answers:{}});
    rpc.mockClear(); expect((await updateTicketAnswers(form({event_id:event,ticket_id:ticket,name:' ',college:'PCCOE'}))).ok).toBe(false); expect(rpc).not.toHaveBeenCalled();
  });
  it('uses only the ticket identifier for the authorized cancellation RPC',async()=>{
    expect((await cancelEventTicket(form({event_id:event,ticket_id:ticket}))).ok).toBe(true);
    expect(rpc).toHaveBeenCalledWith('cancel_event_ticket',{p_ticket:ticket});
  });
  it('requires explicit timezone and whole-number price for settings',async()=>{
    expect((await saveTicketSettings(form({event_id:event,price_paise:'10.5'}))).ok).toBe(false);
    expect((await saveTicketSettings(form({event_id:event,price_paise:'0',deadline:'2028-01-01T10:00'}))).ok).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe('custom questionnaire forwarding', () => {
  it('validates JSON and sends answers to the database for authoritative validation', async () => {
    const answers = { q_12345678: 'Computer' };
    expect((await registerEventTicket(form({ event_id: event, name: 'Demo', college: 'PCCOE', custom_answers: JSON.stringify(answers) }))).ok).toBe(true);
    expect(rpc).toHaveBeenCalledWith('register_event_ticket_questionnaire', expect.objectContaining({ p_answers: answers }));
    rpc.mockClear();
    expect((await registerEventTicket(form({ event_id: event, name: 'Demo', college: 'PCCOE', custom_answers: '[]' }))).ok).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe('college pricing settings', () => {
  it('saves the two prices atomically and preserves a blank external override', async () => {
    expect((await saveTicketSettings(form({ event_id: event, price_paise: '0', external_price_paise: '20000', registration_open: 'on' }))).ok).toBe(true);
    expect(rpc).toHaveBeenCalledWith('save_event_ticket_settings_college_pricing', expect.objectContaining({ p_price: 0, p_external_price: 20000, p_open: true }));
    rpc.mockClear();
    expect((await saveTicketSettings(form({ event_id: event, price_paise: '500', external_price_paise: '' }))).ok).toBe(true);
    expect(rpc).toHaveBeenCalledWith('save_event_ticket_settings_college_pricing', expect.objectContaining({ p_price: 500, p_external_price: null }));
    rpc.mockClear();
    expect((await saveTicketSettings(form({ event_id: event, price_paise: '500', external_price_paise: '-1' }))).ok).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
  });
});


describe('form layout setting', () => {
  it('saves a recognized layout and rejects unknown values before calling the database', async () => {
    expect((await saveEventFormLayout(form({ event_id: event, form_layout: 'ghost' }))).ok).toBe(true);
    expect(rpc).toHaveBeenCalledWith('set_event_form_layout', { p_event: event, p_layout: 'ghost' });
    rpc.mockClear();
    expect((await saveEventFormLayout(form({ event_id: event, form_layout: 'unexpected' }))).ok).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
  });
});
