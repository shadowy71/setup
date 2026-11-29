reset role;
select set_config('request.jwt.claim.role','service_role',false);
insert into auth.users(id,email,email_confirmed_at) values
 ('efab1237-0000-4000-a000-000000000001','pricing.owner@pccoepune.org',now()),
 ('efab1237-0000-4000-a000-000000000002','pricing.visitor@example.com',now()),
 ('efab1237-0000-4000-a000-000000000003','pricing.visitor2@example.com',now()),
 ('efab1237-0000-4000-a000-000000000004','pricing.unverified@example.com',null);
do $$ begin
 perform set_config('request.jwt.claim.sub','efab1237-0000-4000-a000-000000000001',false); perform public.complete_profile('pricing_owner','Owner','Computer Engineering','Third Year');
 perform set_config('request.jwt.claim.sub','efab1237-0000-4000-a000-000000000002',false); perform public.complete_profile('pricing_visitor','Visitor',null,null,null,null);
 perform set_config('request.jwt.claim.sub','efab1237-0000-4000-a000-000000000003',false); perform public.complete_profile('pricing_visitor2','Visitor Two',null,null,null,null);
 perform set_config('request.jwt.claim.sub','efab1237-0000-4000-a000-000000000004',false); perform public.complete_profile('pricing_unverified','Unverified',null,null,null,null);
end $$;
insert into public.events(id,title,description,starts_on,location,status,created_by) values ('efab1237-0000-4000-b000-000000000001','College pricing','Pricing test event','2027-12-01','Hall','published',(select id from public.profiles where username='pricing_owner'));
insert into public.event_ticket_settings(event_id,registration_open,capacity,price_paise,allow_external) values ('efab1237-0000-4000-b000-000000000001',true,10,1000,true);
insert into public.event_referral_codes(event_id,code,discount_type,discount_value,eligible_participants,minimum_amount_paise,created_by) values ('efab1237-0000-4000-b000-000000000001','HALFOFF','percentage',50,'both',1000,(select id from public.profiles where username='pricing_owner'));
set role authenticated;
select set_config('request.jwt.claim.role','authenticated',false);
select set_config('request.jwt.claim.sub','efab1237-0000-4000-a000-000000000002',false);
select public.test_assert((select original_price_paise=1000 from public.preview_event_ticket_price('efab1237-0000-4000-b000-000000000001',null)),'null external price preserves previous shared price');
do $$ begin
 begin perform public.save_event_ticket_settings_college_pricing('efab1237-0000-4000-b000-000000000001',true,null,10,0,2000); raise exception 'visitor changed pricing'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','efab1237-0000-4000-a000-000000000001',false);
select public.save_event_ticket_settings_college_pricing('efab1237-0000-4000-b000-000000000001',true,null,10,0,2000);
select public.test_assert((select original_price_paise=0 and final_price_paise=0 from public.preview_event_ticket_price('efab1237-0000-4000-b000-000000000001',null)),'PCCOE free preview');
do $$ begin
 begin perform public.preview_event_ticket_price('efab1237-0000-4000-b000-000000000001','HALFOFF'); raise exception 'coupon minimum ignored for student'; exception when invalid_parameter_value then null; end;
end $$;
select set_config('test.student_ticket',public.register_event_ticket('efab1237-0000-4000-b000-000000000001',null)::text,false);
select public.test_assert((select original_price_paise=0 and final_price_paise=0 and status='confirmed' from public.ticket_registrations where id=current_setting('test.student_ticket')::uuid),'PCCOE free ticket confirmed');
select set_config('request.jwt.claim.sub','efab1237-0000-4000-a000-000000000002',false);
select public.test_assert((select original_price_paise=2000 and discount_paise=1000 and final_price_paise=1000 from public.preview_event_ticket_price('efab1237-0000-4000-b000-000000000001','HALFOFF')),'visitor coupon uses visitor price');
select set_config('test.visitor_ticket',public.register_event_ticket('efab1237-0000-4000-b000-000000000001','HALFOFF')::text,false);
select public.test_assert((select original_price_paise=2000 and discount_paise=1000 and final_price_paise=1000 and status='pending_payment' from public.ticket_registrations where id=current_setting('test.visitor_ticket')::uuid),'visitor registration snapshots separate price');
select set_config('request.jwt.claim.sub','efab1237-0000-4000-a000-000000000001',false);
select public.save_event_ticket_settings_college_pricing('efab1237-0000-4000-b000-000000000001',true,null,10,500,0);
select set_config('request.jwt.claim.sub','efab1237-0000-4000-a000-000000000002',false);
select public.test_assert((select original_price_paise=2000 and final_price_paise=1000 from public.ticket_registrations where id=current_setting('test.visitor_ticket')::uuid),'old price snapshot unchanged');
select set_config('request.jwt.claim.sub','efab1237-0000-4000-a000-000000000003',false);
select public.test_assert((select original_price_paise=0 from public.preview_event_ticket_price('efab1237-0000-4000-b000-000000000001',null)),'external zero price is free');
select set_config('test.visitor_free',public.register_event_ticket('efab1237-0000-4000-b000-000000000001',null)::text,false);
select public.test_assert((select status='confirmed' and final_price_paise=0 from public.ticket_registrations where id=current_setting('test.visitor_free')::uuid),'external free registration confirmed');
select set_config('request.jwt.claim.sub','efab1237-0000-4000-a000-000000000004',false);
do $$ begin
 begin perform public.register_event_ticket('efab1237-0000-4000-b000-000000000001',null); raise exception 'unverified visitor accepted'; exception when insufficient_privilege then null; end;
end $$;
reset role;
