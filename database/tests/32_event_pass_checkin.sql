reset role;
select set_config('request.jwt.claim.role','service_role',false);
insert into auth.users(id,email,email_confirmed_at) values
 ('79000000-0000-4000-a000-000000000001','pass.owner@pccoepune.org',now()),
 ('79000000-0000-4000-a000-000000000002','pass.user@pccoepune.org',now()),
 ('79000000-0000-4000-a000-000000000003','pass.staff@pccoepune.org',now()),
 ('79000000-0000-4000-a000-000000000004','pass.visitor@example.org',now());
do $$ begin
 perform set_config('request.jwt.claim.sub','79000000-0000-4000-a000-000000000001',false); perform public.complete_profile('pass_owner','Pass Owner','Computer Engineering','Third Year');
 perform set_config('request.jwt.claim.sub','79000000-0000-4000-a000-000000000002',false); perform public.complete_profile('pass_user','Pass User','Computer Engineering','Third Year');
 perform set_config('request.jwt.claim.sub','79000000-0000-4000-a000-000000000003',false); perform public.complete_profile('pass_staff','Pass Staff','Computer Engineering','Third Year');
 perform set_config('request.jwt.claim.sub','79000000-0000-4000-a000-000000000004',false); perform public.complete_profile('pass_visitor','Pass Visitor',null,null,null,null);
end $$;
insert into public.events(id,title,description,starts_on,location,status,created_by) values
 ('79000000-0000-4000-b000-000000000001','Pass event','Pass test event','2027-12-01','Hall','published',(select id from public.profiles where username='pass_owner')),
 ('79000000-0000-4000-b000-000000000002','Different event','Pass test event','2027-12-02','Hall','published',(select id from public.profiles where username='pass_owner')),
 ('79000000-0000-4000-b000-000000000003','Paid event','Pass test event','2027-12-02','Hall','published',(select id from public.profiles where username='pass_owner'));
insert into public.event_ticket_settings(event_id,registration_open,allow_external,price_paise) values
 ('79000000-0000-4000-b000-000000000001',true,true,0),('79000000-0000-4000-b000-000000000002',true,true,0),('79000000-0000-4000-b000-000000000003',true,true,1000);
set role authenticated;
select set_config('request.jwt.claim.role','authenticated',false);
select set_config('request.jwt.claim.sub','79000000-0000-4000-a000-000000000002',false);
select set_config('test.pass_ticket',public.register_event_ticket('79000000-0000-4000-b000-000000000001',null)::text,false);
select set_config('test.pass_code',(select credential from public.get_own_event_pass('79000000-0000-4000-b000-000000000001',current_setting('test.pass_ticket')::uuid)),false);
select public.test_assert(current_setting('test.pass_code') ~ '^cp1_[0-9a-f]{64}$','opaque credential issued');
select public.test_assert((select credential=current_setting('test.pass_code') from public.get_own_event_pass('79000000-0000-4000-b000-000000000001',current_setting('test.pass_ticket')::uuid)),'pass issuance idempotent');
select set_config('test.paid_ticket',public.register_event_ticket('79000000-0000-4000-b000-000000000003',null)::text,false);
select public.test_assert((select count(*)=0 from public.get_own_event_pass('79000000-0000-4000-b000-000000000003',current_setting('test.paid_ticket')::uuid)),'pending payment cannot receive pass');
do $$ begin
 begin perform public.check_in_event_ticket('79000000-0000-4000-b000-000000000001',current_setting('test.pass_code')); raise exception 'unauthorized check-in'; exception when insufficient_privilege then null; end;
 begin perform 1 from public.event_ticket_passes; raise exception 'direct pass access allowed'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','79000000-0000-4000-a000-000000000004',false);
select public.test_assert((select count(*)=0 from public.get_own_event_pass('79000000-0000-4000-b000-000000000001',current_setting('test.pass_ticket')::uuid)),'another participant cannot obtain pass');
select set_config('test.visitor_ticket',public.register_event_ticket('79000000-0000-4000-b000-000000000001',null)::text,false);
select set_config('test.visitor_code',(select credential from public.get_own_event_pass('79000000-0000-4000-b000-000000000001',current_setting('test.visitor_ticket')::uuid)),false);
select set_config('request.jwt.claim.sub','79000000-0000-4000-a000-000000000001',false);
select public.set_event_permission('79000000-0000-4000-b000-000000000001','pass_staff','manage_checkin',true);
select public.test_assert((select result='invalid' from public.check_in_event_ticket('79000000-0000-4000-b000-000000000002',current_setting('test.pass_code'))),'cross-event code denied');
select set_config('request.jwt.claim.sub','79000000-0000-4000-a000-000000000003',false);
select public.test_assert((select result='invalid' from public.check_in_event_ticket('79000000-0000-4000-b000-000000000001','bogus')),'invalid code rejected');
select public.test_assert((select result='checked_in' from public.check_in_event_ticket('79000000-0000-4000-b000-000000000001',current_setting('test.pass_code'))),'first check-in succeeds');
select public.test_assert((select result='already_checked_in' from public.check_in_event_ticket('79000000-0000-4000-b000-000000000001',current_setting('test.pass_code'))),'repeat check-in rejected');
select public.test_assert((select result='checked_in' from public.check_in_event_ticket('79000000-0000-4000-b000-000000000001',current_setting('test.visitor_code'))),'visitor pass check-in succeeds');
select public.test_assert(not public.has_event_permission('79000000-0000-4000-b000-000000000001','view_dashboard'),'check-in grant does not imply dashboard');
select set_config('request.jwt.claim.sub','79000000-0000-4000-a000-000000000002',false);
select public.cancel_event_ticket(current_setting('test.pass_ticket')::uuid);
select set_config('request.jwt.claim.sub','79000000-0000-4000-a000-000000000003',false);
select public.test_assert((select result='cancelled' from public.check_in_event_ticket('79000000-0000-4000-b000-000000000001',current_setting('test.pass_code'))),'cancelled ticket denied');
reset role;
select public.test_assert((select count(*)=2 from public.audit_logs where action='event_ticket_checked_in' and target_id='79000000-0000-4000-b000-000000000001'),'each successful check-in audited once');
