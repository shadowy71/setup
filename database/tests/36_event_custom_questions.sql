reset role;
select set_config('request.jwt.claim.role','service_role',false);
insert into auth.users(id,email,email_confirmed_at) values
 ('efab1236-0000-4000-a000-000000000001','questions.owner@pccoepune.org',now()),
 ('efab1236-0000-4000-a000-000000000002','questions.student@pccoepune.org',now()),
 ('efab1236-0000-4000-a000-000000000003','questions.other@pccoepune.org',now());
do $$ begin
 perform set_config('request.jwt.claim.sub','efab1236-0000-4000-a000-000000000001',false); perform public.complete_profile('questions_owner','Owner','Computer Engineering','Third Year');
 perform set_config('request.jwt.claim.sub','efab1236-0000-4000-a000-000000000002',false); perform public.complete_profile('questions_student','Student','Computer Engineering','Third Year');
 perform set_config('request.jwt.claim.sub','efab1236-0000-4000-a000-000000000003',false); perform public.complete_profile('questions_other','Other','Computer Engineering','Third Year');
end $$;
insert into public.events(id,title,description,starts_on,location,status,created_by) values ('efab1236-0000-4000-b000-000000000001','Questions test','A longer description for questions tests','2027-12-01','Hall','published',(select id from public.profiles where username='questions_owner'));
insert into public.event_ticket_settings(event_id,registration_open,capacity,price_paise) values ('efab1236-0000-4000-b000-000000000001',true,10,0);
set role authenticated;
select set_config('request.jwt.claim.role','authenticated',false);
select set_config('request.jwt.claim.sub','efab1236-0000-4000-a000-000000000003',false);
do $$ begin
 begin perform public.save_event_questions('efab1236-0000-4000-b000-000000000001','[]'); raise exception 'unauthorized question edit'; exception when insufficient_privilege then null; end;
 begin perform public.event_ticket_custom_answers('efab1236-0000-4000-b000-000000000001'); raise exception 'unauthorized question read'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','efab1236-0000-4000-a000-000000000001',false);
select public.save_event_questions('efab1236-0000-4000-b000-000000000001','[{"id":"q_12345678","label":"Department","type":"short","required":true,"min_length":2,"max_length":20},{"id":"q_87654321","label":"Tracks","type":"multiple","required":true,"options":["Art","Tech"]}]');
do $$ begin
 begin perform public.save_event_questions('efab1236-0000-4000-b000-000000000001','[{"id":"q_12345678","label":"Bad","type":"single","required":true,"options":["A","A"]}]'); raise exception 'duplicate choices accepted'; exception when invalid_parameter_value then null; end;
end $$;
select set_config('request.jwt.claim.sub','efab1236-0000-4000-a000-000000000002',false);
do $$ begin
 begin perform public.register_event_ticket_questionnaire('efab1236-0000-4000-b000-000000000001',null,'Name','College','', '{"q_12345678":"   ","q_87654321":["Tech"]}'); raise exception 'blank answer accepted'; exception when invalid_parameter_value then null; end;
 begin perform public.register_event_ticket_questionnaire('efab1236-0000-4000-b000-000000000001',null,'Name','College','', '{}'); raise exception 'missing answers accepted'; exception when invalid_parameter_value then null; end;
 begin perform public.register_event_ticket_questionnaire('efab1236-0000-4000-b000-000000000001',null,'Name','College','', '{"q_12345678":"IT","q_87654321":["wrong"]}'); raise exception 'bad choice accepted'; exception when invalid_parameter_value then null; end;
 -- A legacy direct call must not bypass the required questions at commit.
 begin perform public.register_event_ticket('efab1236-0000-4000-b000-000000000001',null); set constraints ticket_custom_answers_guard immediate; raise exception 'legacy bypass accepted'; exception when invalid_parameter_value then null; end;
end $$;
select set_config('test.question_ticket',public.register_event_ticket_questionnaire('efab1236-0000-4000-b000-000000000001',null,'Name','College','','{"q_12345678":"Computer","q_87654321":["Art","Tech"]}')::text,false);
select public.test_assert((select custom_answers->>'q_12345678'='Computer' from public.ticket_registrations where id=current_setting('test.question_ticket')::uuid),'custom answers stored for owner');
select public.update_event_questionnaire(current_setting('test.question_ticket')::uuid,'Name','College','','{"q_12345678":"Electrical","q_87654321":["Tech"]}');
select set_config('request.jwt.claim.sub','efab1236-0000-4000-a000-000000000003',false);
do $$ begin
 begin perform public.update_event_questionnaire(current_setting('test.question_ticket')::uuid,'Attack','College','','{}'); raise exception 'other user changed answers'; exception when insufficient_privilege then null; end;
 begin perform public.event_ticket_custom_answers('efab1236-0000-4000-b000-000000000001'); raise exception 'other user read answers'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','efab1236-0000-4000-a000-000000000001',false);
select public.test_assert((public.export_event_participants('efab1236-0000-4000-b000-000000000001')->0->'custom_answers'->0->>'question')='Department','export includes question labels');
select public.test_assert((select custom_answers->>'q_12345678'='Electrical' from public.event_ticket_custom_answers('efab1236-0000-4000-b000-000000000001')),'owner sees updated answers');
select public.test_assert(public.event_questions_locked('efab1236-0000-4000-b000-000000000001'),'questionnaire locked after registration');
do $$ begin
 begin perform public.save_event_questions('efab1236-0000-4000-b000-000000000001','[]'); raise exception 'questionnaire changed after registration'; exception when invalid_parameter_value then null; end;
end $$;
reset role;
