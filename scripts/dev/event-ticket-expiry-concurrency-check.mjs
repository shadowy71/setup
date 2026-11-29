/** Real concurrent PostgreSQL expiry/admission/cancellation, not mocked RPCs. */
import assert from 'node:assert/strict';
import { Client } from 'pg';
import { startDatabase, applyMigrations, shutdown } from './harness.mjs';
const { pg, client } = await startDatabase({ port: 55447, database: 'expiry_race', dataDirName: 'expiry-race' });
const dbs=[];
try {
  await applyMigrations(client);
  await client.query(`select set_config('request.jwt.claim.role','service_role',false);
    insert into auth.users(id,email) values ('82000000-0000-4000-a000-000000000001','expiry.owner@pccoepune.org'),('82000000-0000-4000-a000-000000000002','expiry.one@pccoepune.org'),('82000000-0000-4000-a000-000000000003','expiry.two@pccoepune.org');
    select set_config('request.jwt.claim.sub','82000000-0000-4000-a000-000000000001',false); select public.complete_profile('expiry_owner','Expiry Owner','Computer Engineering','Third Year');
    select set_config('request.jwt.claim.sub','82000000-0000-4000-a000-000000000002',false); select public.complete_profile('expiry_one','Expiry One','Computer Engineering','Third Year');
    select set_config('request.jwt.claim.sub','82000000-0000-4000-a000-000000000003',false); select public.complete_profile('expiry_two','Expiry Two','Computer Engineering','Third Year');
    insert into public.events(id,title,description,starts_on,location,status,created_by)
      select ('82000000-0000-4000-b000-'||lpad(n::text,12,'0'))::uuid,'Expiry race','A concurrency test event','2027-12-01','Hall','published',(select id from public.profiles where username='expiry_owner') from generate_series(1,4) n;
    insert into public.event_ticket_settings(event_id,registration_open,capacity,price_paise)
      select id,true,case when id='82000000-0000-4000-b000-000000000003' then 2 else 1 end,1000 from public.events where id::text like '82000000-0000-4000-b000-%';
    insert into public.event_referral_codes(event_id,code,discount_type,discount_value,max_redemptions,created_by)
      values ('82000000-0000-4000-b000-000000000001','LIMITED','none',0,1,(select id from public.profiles where username='expiry_owner'));`);
  for (const [role,sub] of [['authenticated','82000000-0000-4000-a000-000000000002'],['authenticated','82000000-0000-4000-a000-000000000003'],['service_role',null],['service_role',null]]) {
    const db=new Client({host:'127.0.0.1',port:55447,database:'postgres',user:'postgres',password:'postgres'}); await db.connect(); dbs.push(db);
    await db.query(`set role ${role}`); await db.query("select set_config('request.jwt.claim.role',$1,false),set_config('request.jwt.claim.sub',$2,false)",[role,sub||'']);
  }
  const event=n=>`82000000-0000-4000-b000-${String(n).padStart(12,'0')}`;
  const register=async (db,n,code=null)=>(await db.query('select public.register_event_ticket($1,$2) id',[event(n),code])).rows[0].id;
  const overdue=async (...ids)=>client.query("update public.ticket_registrations set expires_at=clock_timestamp()-interval '1 second' where id=any($1::uuid[])",[ids]);
  const status=async id=>(await client.query('select status from public.ticket_registrations where id=$1',[id])).rows[0].status;
  const first=await register(dbs[0],1,'LIMITED'); await overdue(first);
  const [replacement] = await Promise.all([register(dbs[1],1,'LIMITED'),dbs[2].query('select public.expire_ticket_reservations_batch(1)')]);
  assert.equal(await status(first),'expired'); assert.equal(await status(replacement),'pending_payment');
  assert.equal((await client.query("select count(*)::int n from public.ticket_registrations where event_id=$1 and status in ('confirmed','pending_payment')",[event(1)])).rows[0].n,1);
  const cancelRace=await register(dbs[0],2); await overdue(cancelRace);
  await Promise.all([dbs[0].query('select public.cancel_event_ticket($1)',[cancelRace]),dbs[3].query('select public.expire_ticket_reservations_batch(1)')]);
  assert.equal(await status(cancelRace),'expired');
  const a=await register(dbs[0],3), b=await register(dbs[1],3), c=await register(dbs[0],4); await overdue(a,b,c);
  const results=await Promise.all([dbs[2].query('select public.expire_ticket_reservations_batch(1) n'),dbs[3].query('select public.expire_ticket_reservations_batch(1) n')]);
  let processed=results.reduce((n,r)=>n+r.rows[0].n,0);
  for(let i=0;i<5;i++) { const r=await dbs[2].query('select public.expire_ticket_reservations_batch(1) n'); processed+=r.rows[0].n; if(!r.rows[0].n) break; }
  assert.equal(processed,3); for(const id of [a,b,c]) assert.equal(await status(id),'expired');
  assert.equal((await dbs[2].query('select public.expire_ticket_reservations_batch(1) n')).rows[0].n,0);
  const audit=await client.query("select sum((metadata->>'count')::int)::int n from public.audit_logs where action='ticket_reservations_expired' and target_id in ($1,$2,$3,$4)",[event(1),event(2),event(3),event(4)]);
  assert.equal(audit.rows[0].n,5);
  console.log('PASS: registration/expiry and cancellation/expiry races; concurrent bounded workers; exact-once releases and audit counts');
} finally { for (const db of dbs) await db.end(); await shutdown(pg,client); }
