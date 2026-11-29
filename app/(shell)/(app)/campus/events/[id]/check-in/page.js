import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth/session';
import { getServerClient } from '@/lib/supabase/server';
import { UUID_REGEX } from '@/lib/constants';
import { Card, PageHeader } from '@/components/ui';
import { EventCheckIn } from '@/components/events/EventCheckIn';
export const metadata={title:'Event check-in'};
export default async function CheckInPage({params}) {
  const {id}=await params; if(!UUID_REGEX.test(id))notFound(); await requireUser();
  const db=await getServerClient(); const {data,error}=await db.rpc('has_event_permission',{p_event:id,p_permission:'manage_checkin'});
  if(error||!data)notFound();
  return <div className="flex flex-col gap-4"><PageHeader title="Event check-in" back={{href:`/campus/events/${id}`,label:'Event'}}/><Card className="p-4"><EventCheckIn eventId={id}/></Card></div>;
}
