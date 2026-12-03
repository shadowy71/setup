import { FilterDisclosure } from '@/components/filters/FilterDisclosure';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth/session';
import { getServerClient } from '@/lib/supabase/server';
import { UUID_REGEX } from '@/lib/constants';
import { ActionForm } from '@/components/forms/ActionForm';
import { markPaymentReviewed } from '@/lib/actions/event-payments';
import { Card, Notice, PageHeader } from '@/components/ui';
export const metadata={title:'Event payments'};
export default async function EventPayments({params,searchParams}) {
  const {id}=await params;if(!UUID_REGEX.test(id))notFound();await requireUser();const db=await getServerClient();
  const {data:allowed,error:accessError}=await db.rpc('has_event_permission',{p_event:id,p_permission:'view_payments'});if(accessError||!allowed)notFound();
  const [{data,error},{data:canManage}]=await Promise.all([db.rpc('event_payment_admin_list',{p_event:id}),db.rpc('has_event_permission',{p_event:id,p_permission:'manage_payments'})]);
  const filter=String((await searchParams)?.status||'all');const valid=['pending','failed','confirmed','refund_required'];const selected=valid.includes(filter)?filter:'all';
  const rows=(data||[]).filter(row=>selected==='all'||row.outcome===selected);
  return <div className="flex flex-col gap-4"><PageHeader title="Event payments" back={{href:`/campus/events/${id}`,label:'Event'}}/><Notice tone="warning">Test mode only. Refund-required entries need manual investigation; no refund is issued here.</Notice>
    <Card className="flex flex-col gap-3 p-4"><FilterDisclosure active={selected !== 'all'}><form><label>Status <select name="status" defaultValue={selected} className="control control-select"><option value="all">All</option>{valid.map(status=><option key={status} value={status}>{status.replaceAll('_',' ')}</option>)}</select></label> <button className="btn btn-secondary btn-sm">Filter</button></form></FilterDisclosure>
    {error?<Notice tone="warning">Payment records unavailable.</Notice>:rows.length?rows.map(row=><div key={row.payment_id || row.ticket_id} className="border-b py-2 text-sm"><strong>{row.outcome.replaceAll('_',' ')}</strong> · ₹{(row.amount_paise/100).toFixed(2)} {row.currency}<br/>Order {row.order_id || 'not bound'} · Payment {row.payment_id || 'not received'}<br/>Registration {row.ticket_id} · {row.provider_status} · {row.reason||'No exception'} · {row.registration_status} · Review: {row.reconciliation_status || 'not applicable'}{canManage && row.outcome==='refund_required' && row.reconciliation_status==='open' ? <ActionForm action={markPaymentReviewed} hidden={{event_id:id,payment_id:row.payment_id}} submitLabel="Mark reviewed (not refunded)" successMessage="Marked reviewed; refund is not automatic." fields={[]} /> : null}</div>):<p className="text-sm">No payment records match this filter.</p>}
    </Card></div>;
}
