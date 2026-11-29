reset role;
select set_config('request.jwt.claim.role','service_role',false);
insert into auth.users(id,email,email_confirmed_at) values
 ('efab1235-0000-4000-a000-000000000001','export.owner@pccoepune.org',now()),
 ('efab1235-0000-4000-a000-000000000002','export.student@pccoepune.org',now()),
 ('efab1235-0000-4000-a000-000000000003','export.staff@pccoepune.org',now());
do $$ begin
 perform set_config('request.jwt.claim.sub','efab1235-0000-4000-a000-000000000001',false); perform public.complete_profile('export_owner','Owner','Computer Engineering','Third Year');
 perform set_config('request.jwt.claim.sub','efab1235-0000-4000-a000-000000000002',false); perform public.complete_profile('export_student','Student','Computer Engineering','Third Year');
 perform set_config('request.jwt.claim.sub','efab1235-0000-4000-a000-000000000003',false); perform public.complete_profile('export_staff','Staff','Computer Engineering','Third Year');
end $$;
insert into public.events(id,title,description,starts_on,location,status,created_by) values ('efab1235-0000-4000-b000-000000000001','Export test','A longer description for export tests','2027-12-01','Hall','published',(select id from public.profiles where username='export_owner'));
insert into public.event_ticket_settings(event_id,registration_open,capacity,price_paise) values ('efab1235-0000-4000-b000-000000000001',true,3,0);
set role authenticated;
select set_config('request.jwt.claim.role','authenticated',false);
select set_config('request.jwt.claim.sub','efab1235-0000-4000-a000-000000000002',false);
select public.register_event_ticket_with_answers('efab1235-0000-4000-b000-000000000001',null,'Event Name','College','Private note');
do $$ begin
 begin perform public.export_event_participants('efab1235-0000-4000-b000-000000000001'); raise exception 'participant export accepted'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','efab1235-0000-4000-a000-000000000001',false);
select public.test_assert((public.export_event_participants('efab1235-0000-4000-b000-000000000001')->0->>'name')='Event Name','owner export includes answers');
select public.set_event_permission_by_id('efab1235-0000-4000-b000-000000000001',(select id from public.public_profiles where username='export_staff'),'view_dashboard',true);
select public.set_event_permission_by_id('efab1235-0000-4000-b000-000000000001',(select id from public.public_profiles where username='export_staff'),'export_registrations',true);
select set_config('request.jwt.claim.sub','efab1235-0000-4000-a000-000000000003',false);
do $$ begin
 begin perform public.export_event_participants('efab1235-0000-4000-b000-000000000001'); raise exception 'export grant alone exposed data'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','efab1235-0000-4000-a000-000000000001',false);
select public.set_event_permission_by_id('efab1235-0000-4000-b000-000000000001',(select id from public.public_profiles where username='export_staff'),'view_rsvps',true);
select set_config('request.jwt.claim.sub','efab1235-0000-4000-a000-000000000003',false);
select public.test_assert(jsonb_array_length(public.export_event_participants('efab1235-0000-4000-b000-000000000001'))=1,'explicit viewer and exporter can export');
reset role;
select public.test_assert((select count(*)=2 from public.audit_logs where action='event_participants_exported' and target_id='efab1235-0000-4000-b000-000000000001'),'successful exports audited');
select public.test_assert(not has_function_privilege('anon','public.export_event_participants(uuid)','execute'),'anonymous export denied');
