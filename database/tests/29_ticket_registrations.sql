-- Tickets are separate from RSVPs; direct writes and cross-user reads are denied.
reset role;
select set_config('request.jwt.claim.role','service_role',false);
insert into auth.users(id,email) values
 ('85000000-0000-4000-a000-000000000001','ticket.owner@pccoepune.org'),
 ('85000000-0000-4000-a000-000000000002','ticket.student@pccoepune.org'),
 ('85000000-0000-4000-a000-000000000003','ticket.other@pccoepune.org'),
 ('85000000-0000-4000-a000-000000000004','ticket.visitor@example.com'),
 ('85000000-0000-4000-a000-000000000005','ticket.super@pccoepune.org') on conflict do nothing;
do $$ begin
 perform set_config('request.jwt.claim.sub','85000000-0000-4000-a000-000000000001',false);
 perform public.complete_profile('ticket_owner','Ticket Owner','Computer Engineering','Third Year');
 perform set_config('request.jwt.claim.sub','85000000-0000-4000-a000-000000000002',false);
 perform public.complete_profile('ticket_student','Ticket Student','Computer Engineering','Third Year');
 perform set_config('request.jwt.claim.sub','85000000-0000-4000-a000-000000000003',false);
 perform public.complete_profile('ticket_other','Ticket Other','Computer Engineering','Third Year');
 perform set_config('request.jwt.claim.sub','85000000-0000-4000-a000-000000000004',false);
 perform public.complete_profile('ticket_visitor','Ticket Visitor',null,null,null,null);
 perform set_config('request.jwt.claim.sub','85000000-0000-4000-a000-000000000005',false);
 perform public.complete_profile('ticket_super','Ticket Super','Computer Engineering','Third Year');
end $$;
insert into public.user_roles(user_id,role_key) select id,'super_admin' from public.profiles where username='ticket_super';
insert into public.events(id,title,description,starts_on,location,status,created_by) values
 ('85000000-0000-4000-b000-000000000001','Ticket Event','Ticket test event','2027-12-01','Hall','published',(select id from public.profiles where username='ticket_owner')),
 ('85000000-0000-4000-b000-000000000002','Other Ticket Event','Another ticket test event','2027-12-02','Hall','published',(select id from public.profiles where username='ticket_owner'));
insert into public.event_ticket_settings(event_id,registration_open,capacity,price_paise) values
 ('85000000-0000-4000-b000-000000000001',true,3,10000),
 ('85000000-0000-4000-b000-000000000002',true,1,0);
insert into public.event_referral_codes(event_id,code,discount_type,discount_value,eligible_participants,created_by,max_redemptions) values
 ('85000000-0000-4000-b000-000000000001','PERCENT','percentage',100,'both',(select id from public.profiles where username='ticket_owner'),1),
 ('85000000-0000-4000-b000-000000000001','PERCENT25','percentage',25,'pccoe',(select id from public.profiles where username='ticket_owner'),null),
 ('85000000-0000-4000-b000-000000000001','FIXED','fixed',1500,'pccoe',(select id from public.profiles where username='ticket_owner'),null),
 ('85000000-0000-4000-b000-000000000001','EXTERNAL','none',0,'external',(select id from public.profiles where username='ticket_owner'),null),
 ('85000000-0000-4000-b000-000000000001','TRACK','none',0,'both',(select id from public.profiles where username='ticket_owner'),null),
 ('85000000-0000-4000-b000-000000000001','EXPIRED','none',0,'both',(select id from public.profiles where username='ticket_owner'),null);
update public.event_referral_codes set valid_until=now()-interval '1 day' where code='EXPIRED';
insert into public.event_referral_codes(event_id,code,discount_type,discount_value,eligible_participants,active,created_by) values ('85000000-0000-4000-b000-000000000001','INACTIVE','none',0,'both',false,(select id from public.profiles where username='ticket_owner'));
set role authenticated;
select set_config('request.jwt.claim.role','authenticated',false);
select set_config('request.jwt.claim.sub','85000000-0000-4000-a000-000000000002',false);
do $$ begin
 begin perform public.register_event_ticket('85000000-0000-4000-b000-000000000001','INACTIVE'); raise exception 'inactive code accepted'; exception when invalid_parameter_value then null; end;
 begin perform public.register_event_ticket('85000000-0000-4000-b000-000000000001','EXPIRED'); raise exception 'expired code accepted'; exception when invalid_parameter_value then null; end;
 begin perform public.register_event_ticket('85000000-0000-4000-b000-000000000001','EXTERNAL'); raise exception 'ineligible code accepted'; exception when invalid_parameter_value then null; end;
 begin perform public.register_event_ticket('85000000-0000-4000-b000-000000000002','PERCENT'); raise exception 'cross-event code accepted'; exception when invalid_parameter_value then null; end;
 begin insert into public.ticket_registrations(event_id,user_id,status,original_price_paise,discount_paise,final_price_paise) values('85000000-0000-4000-b000-000000000001',public.current_profile_id(),'confirmed',0,0,0); raise exception 'direct insert succeeded'; exception when insufficient_privilege then null; end;
end $$;
select public.test_assert((select count(*)=0 from public.ticket_registrations where event_id='85000000-0000-4000-b000-000000000001'), 'failed validations do not create tickets');
select set_config('test.ticket_one',public.register_event_ticket('85000000-0000-4000-b000-000000000001','PERCENT')::text,false);
do $$ begin
 begin update public.ticket_registrations set final_price_paise=0 where id=current_setting('test.ticket_one')::uuid; raise exception 'direct manipulation succeeded'; exception when insufficient_privilege then null; end;
end $$;
select public.test_assert((select status='confirmed' and original_price_paise=10000 and discount_paise=10000 and final_price_paise=0 from public.ticket_registrations where id=current_setting('test.ticket_one')::uuid),'100 percent discount confirms zero price');
select public.test_assert(public.register_event_ticket('85000000-0000-4000-b000-000000000001',null)=current_setting('test.ticket_one')::uuid,'duplicate request returns existing registration');
select set_config('request.jwt.claim.sub','85000000-0000-4000-a000-000000000003',false);
select public.test_assert((select count(*)=0 from public.ticket_registrations where id=current_setting('test.ticket_one')::uuid),'another participant cannot read ticket');
do $$ begin
 begin perform public.register_event_ticket('85000000-0000-4000-b000-000000000001','PERCENT'); raise exception 'global limit ignored'; exception when invalid_parameter_value then null; end;
 begin perform public.cancel_event_ticket(current_setting('test.ticket_one')::uuid); raise exception 'cancelled another user ticket'; exception when invalid_parameter_value then null; end;
end $$;
select set_config('test.ticket_two',public.register_event_ticket('85000000-0000-4000-b000-000000000001','FIXED')::text,false);
select public.test_assert((select status='pending_payment' and discount_paise=1500 and final_price_paise=8500 from public.ticket_registrations where id=current_setting('test.ticket_two')::uuid),'paid discounted ticket remains pending');
select public.cancel_event_ticket(current_setting('test.ticket_two')::uuid);
select set_config('test.ticket_track',public.register_event_ticket('85000000-0000-4000-b000-000000000001','TRACK')::text,false);
select public.test_assert((select status='pending_payment' and discount_paise=0 and referral_snapshot->>'code'='TRACK' from public.ticket_registrations where id=current_setting('test.ticket_track')::uuid),'tracking code records zero discount');
select set_config('request.jwt.claim.sub','85000000-0000-4000-a000-000000000002',false);
select public.cancel_event_ticket(current_setting('test.ticket_one')::uuid);
select set_config('test.ticket_pct',public.register_event_ticket('85000000-0000-4000-b000-000000000001','PERCENT25')::text,false);
select public.test_assert((select status='pending_payment' and discount_paise=2500 and final_price_paise=7500 from public.ticket_registrations where id=current_setting('test.ticket_pct')::uuid),'percentage discount calculated server-side');
select set_config('test.free_ticket',public.register_event_ticket('85000000-0000-4000-b000-000000000002',null)::text,false);
select public.test_assert((select status='confirmed' and final_price_paise=0 from public.ticket_registrations where id=current_setting('test.free_ticket')::uuid),'free event confirms');
select public.cancel_event_ticket(current_setting('test.free_ticket')::uuid);
select set_config('request.jwt.claim.sub','85000000-0000-4000-a000-000000000003',false);
select public.test_assert(public.register_event_ticket('85000000-0000-4000-b000-000000000002',null) is not null,'cancellation releases ticket capacity');
reset role;
select set_config('request.jwt.claim.role','service_role',false);
update public.event_referral_codes set active=false,discount_value=50 where code='PERCENT';
select public.test_assert((select referral_snapshot->>'discount_value'='100' from public.ticket_registrations where id=current_setting('test.ticket_one')::uuid),'referral snapshot survives edits');
select public.test_assert((select count(*)=0 from public.event_registrations where event_id in ('85000000-0000-4000-b000-000000000001','85000000-0000-4000-b000-000000000002')),'tickets do not create legacy RSVPs');
set role authenticated;
select set_config('request.jwt.claim.role','authenticated',false);
select set_config('request.jwt.claim.sub','85000000-0000-4000-a000-000000000001',false);
select public.set_event_permission('85000000-0000-4000-b000-000000000001','ticket_other','view_dashboard',true);
select public.set_event_permission('85000000-0000-4000-b000-000000000001','ticket_other','manage_referrals',true);
select set_config('request.jwt.claim.sub','85000000-0000-4000-a000-000000000003',false);
select public.test_assert((select count(*)>0 from public.event_ticket_summary('85000000-0000-4000-b000-000000000001')), 'dashboard assignee sees aggregates');
select public.test_assert((select count(*)>0 from public.event_referral_stats('85000000-0000-4000-b000-000000000001')), 'referral assignee sees aggregates');
select public.test_assert((select count(*)=0 from public.ticket_registrations where id=current_setting('test.ticket_pct')::uuid), 'dashboard and referral grants do not expose other tickets');
select public.test_assert(not public.has_event_permission('85000000-0000-4000-b000-000000000001','view_payments'), 'referral grant does not grant payment access');
select set_config('request.jwt.claim.sub','85000000-0000-4000-a000-000000000001',false);
select public.set_event_permission('85000000-0000-4000-b000-000000000001','ticket_other','view_dashboard',false);
select public.set_event_permission('85000000-0000-4000-b000-000000000001','ticket_other','manage_referrals',false);
select set_config('request.jwt.claim.sub','85000000-0000-4000-a000-000000000003',false);
do $$ begin
 begin perform public.event_ticket_summary('85000000-0000-4000-b000-000000000001'); raise exception 'revoked summary succeeded'; exception when insufficient_privilege then null; end;
 begin perform public.event_referral_stats('85000000-0000-4000-b000-000000000001'); raise exception 'revoked stats succeeded'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','85000000-0000-4000-a000-000000000005',false);
select public.test_assert((select count(*)>0 from public.event_ticket_summary('85000000-0000-4000-b000-000000000001')), 'Super Admin can view aggregates');
select set_config('request.jwt.claim.sub','85000000-0000-4000-a000-000000000004',false);
do $$ begin
 begin perform public.register_event_ticket('85000000-0000-4000-b000-000000000001',null); raise exception 'visitor registration succeeded'; exception when insufficient_privilege then null; end;
end $$;
reset role;
set role anon;
do $$ begin
 begin perform public.register_event_ticket('85000000-0000-4000-b000-000000000001',null); raise exception 'anonymous registration succeeded'; exception when insufficient_privilege then null; end;
end $$;
reset role;
