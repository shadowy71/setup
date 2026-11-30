reset role;
select set_config('request.jwt.claim.role','service_role',false);
insert into auth.users(id,email,email_confirmed_at) values
 ('efab1238-0000-4000-a000-000000000001','layout.owner@pccoepune.org',now()),
 ('efab1238-0000-4000-a000-000000000002','layout.visitor@example.com',now());
do $$ begin
 perform set_config('request.jwt.claim.sub','efab1238-0000-4000-a000-000000000001',false); perform public.complete_profile('layout_owner','Owner','Computer Engineering','Third Year');
 perform set_config('request.jwt.claim.sub','efab1238-0000-4000-a000-000000000002',false); perform public.complete_profile('layout_visitor','Visitor',null,null,null,null);
end $$;
insert into public.events(id,title,description,starts_on,location,status,created_by) values ('efab1238-0000-4000-b000-000000000001','Layout test','A long enough description','2027-12-01','Hall','published',(select id from public.profiles where username='layout_owner'));
insert into public.event_ticket_settings(event_id,registration_open,price_paise,allow_external) values ('efab1238-0000-4000-b000-000000000001',true,0,true);
select public.test_assert((select form_layout='classic' from public.event_ticket_settings where event_id='efab1238-0000-4000-b000-000000000001'),'existing and new settings default to classic');
set role authenticated;
select set_config('request.jwt.claim.role','authenticated',false);
select set_config('request.jwt.claim.sub','efab1238-0000-4000-a000-000000000002',false);
do $$ begin
 begin perform public.set_event_form_layout('efab1238-0000-4000-b000-000000000001','ghost'); raise exception 'unauthorized layout update accepted'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','efab1238-0000-4000-a000-000000000001',false);
do $$ begin
 begin perform public.set_event_form_layout('efab1238-0000-4000-b000-000000000001','bad'); raise exception 'invalid layout accepted'; exception when invalid_parameter_value then null; end;
end $$;
select public.set_event_form_layout('efab1238-0000-4000-b000-000000000001','ghost');
select public.test_assert((select form_layout='ghost' from public.event_ticket_settings where event_id='efab1238-0000-4000-b000-000000000001'),'owner selected ghost');
select set_config('request.jwt.claim.sub','efab1238-0000-4000-a000-000000000002',false);
select set_config('test.layout_ticket',public.register_event_ticket_questionnaire('efab1238-0000-4000-b000-000000000001',null,'Visitor','College','','{}')::text,false);
select public.test_assert((select status='confirmed' and final_price_paise=0 from public.ticket_registrations where id=current_setting('test.layout_ticket')::uuid),'layout does not change registration');
select set_config('request.jwt.claim.sub','efab1238-0000-4000-a000-000000000001',false);
select public.set_event_form_layout('efab1238-0000-4000-b000-000000000001','classic');
reset role;
select public.test_assert((select count(*)=2 from public.audit_logs where target_id='efab1238-0000-4000-b000-000000000001' and action='event_form_layout_updated'),'layout changes are audited even after registration');
