-- Visitor eligibility is enforced inside registration, not by the UI toggle.
reset role;
select set_config('request.jwt.claim.role','service_role',false);
insert into auth.users(id,email,email_confirmed_at) values
 ('80000000-0000-4000-a000-000000000001','external.owner@pccoepune.org',now()),
 ('80000000-0000-4000-a000-000000000002','external.verified@example.com',now()),
 ('80000000-0000-4000-a000-000000000003','external.unverified@example.com',null);
do $$ begin
 perform set_config('request.jwt.claim.sub','80000000-0000-4000-a000-000000000001',false); perform public.complete_profile('external_owner','External Owner','Computer Engineering','Third Year');
 perform set_config('request.jwt.claim.sub','80000000-0000-4000-a000-000000000002',false); perform public.complete_profile('external_verified','External Verified',null,null,null,null);
 perform set_config('request.jwt.claim.sub','80000000-0000-4000-a000-000000000003',false); perform public.complete_profile('external_unverified','External Unverified',null,null,null,null);
end $$;
insert into public.events(id,title,description,starts_on,location,status,created_by) values ('80000000-0000-4000-b000-000000000001','Visitors','Visitor registration test','2027-12-01','Hall','published',(select id from public.profiles where username='external_owner'));
insert into public.event_ticket_settings(event_id,registration_open,capacity,price_paise) values ('80000000-0000-4000-b000-000000000001',true,2,1000);
insert into public.event_referral_codes(event_id,code,discount_type,discount_value,eligible_participants,created_by) values
 ('80000000-0000-4000-b000-000000000001','STUDENT','percentage',100,'pccoe',(select id from public.profiles where username='external_owner')),
 ('80000000-0000-4000-b000-000000000001','VISITOR','percentage',100,'external',(select id from public.profiles where username='external_owner'));
set role authenticated;
select set_config('request.jwt.claim.role','authenticated',false);
select set_config('request.jwt.claim.sub','80000000-0000-4000-a000-000000000002',false);
do $$ begin
 begin perform public.register_event_ticket('80000000-0000-4000-b000-000000000001','VISITOR'); raise exception 'disabled external registration accepted'; exception when insufficient_privilege then null; end;
 begin perform public.set_event_external_registration('80000000-0000-4000-b000-000000000001',true); raise exception 'visitor enabled registration'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','80000000-0000-4000-a000-000000000001',false);
select public.set_event_external_registration('80000000-0000-4000-b000-000000000001',true);
select set_config('request.jwt.claim.sub','80000000-0000-4000-a000-000000000003',false);
do $$ begin
 begin perform public.register_event_ticket('80000000-0000-4000-b000-000000000001','VISITOR'); raise exception 'unverified visitor accepted'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','80000000-0000-4000-a000-000000000002',false);
do $$ begin
 begin perform public.register_event_ticket('80000000-0000-4000-b000-000000000001','STUDENT'); raise exception 'student-only referral accepted'; exception when invalid_parameter_value then null; end;
end $$;
select public.test_assert((select original_price_paise=1000 and discount_paise=1000 and final_price_paise=0 and discount_type='percentage' from public.preview_event_ticket_price('80000000-0000-4000-b000-000000000001','VISITOR')),'preview uses server price and eligible referral');
select public.test_assert((select count(*)=0 from public.ticket_registrations where event_id='80000000-0000-4000-b000-000000000001'),'preview does not reserve capacity or referral use');
reset role;
update public.event_referral_codes set active=false where event_id='80000000-0000-4000-b000-000000000001' and code='VISITOR';
set role authenticated;
do $$ begin
 begin perform public.register_event_ticket('80000000-0000-4000-b000-000000000001','VISITOR'); raise exception 'stale preview accepted'; exception when invalid_parameter_value then null; end;
end $$;
reset role;
update public.event_referral_codes set active=true where event_id='80000000-0000-4000-b000-000000000001' and code='VISITOR';
set role authenticated;
select set_config('test.external_ticket',public.register_event_ticket('80000000-0000-4000-b000-000000000001','VISITOR')::text,false);
select public.test_assert((select status='confirmed' and final_price_paise=0 and referral_snapshot->>'code'='VISITOR' from public.ticket_registrations where id=current_setting('test.external_ticket')::uuid),'verified visitor can use eligible free registration');
reset role;
select public.test_assert((select account_type='visitor' and college_id is null from public.profile_private where auth_user_id='80000000-0000-4000-a000-000000000002'),'visitor identity stays external');
select public.test_assert(not exists(select 1 from public.user_roles where user_id=(select id from public.profiles where username='external_verified') and role_key='student'),'ticket registration does not grant student role');
select public.test_assert((select count(*)=0 from public.event_registrations where event_id='80000000-0000-4000-b000-000000000001'),'external tickets do not create RSVPs');
