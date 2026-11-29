reset role;
select set_config('request.jwt.claim.role','service_role',false);
insert into auth.users(id,email,email_confirmed_at) values
 ('efab1234-0000-4000-a000-000000000001','answers.owner@pccoepune.org',now()),
 ('efab1234-0000-4000-a000-000000000002','answers.student@pccoepune.org',now()),
 ('efab1234-0000-4000-a000-000000000003','answers.other@pccoepune.org',now());
do $$ begin
 perform set_config('request.jwt.claim.sub','efab1234-0000-4000-a000-000000000001',false); perform public.complete_profile('answer_owner','Owner','Computer Engineering','Third Year');
 perform set_config('request.jwt.claim.sub','efab1234-0000-4000-a000-000000000002',false); perform public.complete_profile('answer_student','Original Name','Computer Engineering','Third Year');
 perform set_config('request.jwt.claim.sub','efab1234-0000-4000-a000-000000000003',false); perform public.complete_profile('answer_other','Other','Computer Engineering','Third Year');
end $$;
insert into public.events(id,title,description,starts_on,location,status,created_by) values ('efab1234-0000-4000-b000-000000000001','Answers test','A longer event description for the answers test','2027-12-01','Hall','published',(select id from public.profiles where username='answer_owner'));
insert into public.event_ticket_settings(event_id,registration_open,capacity,price_paise) values ('efab1234-0000-4000-b000-000000000001',true,3,0);
set role authenticated;
select set_config('request.jwt.claim.role','authenticated',false);
select set_config('request.jwt.claim.sub','efab1234-0000-4000-a000-000000000002',false);
select set_config('test.answer_ticket',public.register_event_ticket_with_answers('efab1234-0000-4000-b000-000000000001',null,'Event Name','Other College','Hello')::text,false);
select public.test_assert((select status='confirmed' and registration_answers->>'name'='Event Name' and final_price_paise=0 from public.ticket_registrations where id=current_setting('test.answer_ticket')::uuid),'free registration saves answers atomically');
select public.update_event_ticket_answers(current_setting('test.answer_ticket')::uuid,'Updated','PCCOE','');
select public.test_assert((select registration_answers->>'name'='Updated' from public.ticket_registrations where id=current_setting('test.answer_ticket')::uuid),'participant edits event answers');
select public.test_assert((select display_name='Original Name' from public.profiles where id=public.current_profile_id()),'account name unchanged');
select set_config('request.jwt.claim.sub','efab1234-0000-4000-a000-000000000003',false);
do $$ begin
 begin perform public.update_event_ticket_answers(current_setting('test.answer_ticket')::uuid,'Attack','College',''); raise exception 'other user edited answers'; exception when insufficient_privilege then null; end;
 begin perform public.event_ticket_answers('efab1234-0000-4000-b000-000000000001'); raise exception 'other user read answers'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','efab1234-0000-4000-a000-000000000001',false);
select public.test_assert((select registration_answers->>'name'='Updated' from public.event_ticket_answers('efab1234-0000-4000-b000-000000000001')),'event owner can read answers');
set role authenticated;
select public.set_event_permission_by_id('efab1234-0000-4000-b000-000000000001',(select id from public.public_profiles where username='answer_other'),'manage_checkin',true);
select set_config('request.jwt.claim.sub','efab1234-0000-4000-a000-000000000003',false);
do $$ begin
 begin perform public.event_ticket_answers('efab1234-0000-4000-b000-000000000001'); raise exception 'check-in access exposed answers'; exception when insufficient_privilege then null; end;
 begin update public.ticket_registrations set registration_answers='{}'::jsonb where id=current_setting('test.answer_ticket')::uuid; raise exception 'direct write accepted'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','efab1234-0000-4000-a000-000000000001',false);
select public.set_event_permission_by_id('efab1234-0000-4000-b000-000000000001',(select id from public.public_profiles where username='answer_other'),'view_rsvps',true);
select set_config('request.jwt.claim.sub','efab1234-0000-4000-a000-000000000003',false);
select public.test_assert((select registration_answers->>'name'='Updated' from public.event_ticket_answers('efab1234-0000-4000-b000-000000000001')),'explicit RSVP viewer sees answers');
reset role;
