/** Exercise real concurrent PostgreSQL ticket/coupon transactions. */
import assert from 'node:assert/strict';
import { Client } from 'pg';
import { startDatabase, applyMigrations, shutdown } from './harness.mjs';
const { pg, client } = await startDatabase({ port: 55446, database: 'ticket_race', dataDirName: 'ticket-race' });
const sessions = [];
try {
  await applyMigrations(client);
  await client.query(`select set_config('request.jwt.claim.role','service_role',false);
    insert into auth.users(id,email) values
      ('84000000-0000-4000-a000-000000000001','race.owner@pccoepune.org'),
      ('84000000-0000-4000-a000-000000000002','race.one@pccoepune.org'),
      ('84000000-0000-4000-a000-000000000003','race.two@pccoepune.org');
    select set_config('request.jwt.claim.sub','84000000-0000-4000-a000-000000000001',false);
    select public.complete_profile('race_owner','Race Owner','Computer Engineering','Third Year');
    select set_config('request.jwt.claim.sub','84000000-0000-4000-a000-000000000002',false);
    select public.complete_profile('race_one','Race One','Computer Engineering','Third Year');
    select set_config('request.jwt.claim.sub','84000000-0000-4000-a000-000000000003',false);
    select public.complete_profile('race_two','Race Two','Computer Engineering','Third Year');
    insert into public.events(id,title,description,starts_on,location,status,created_by) values
     ('84000000-0000-4000-b000-000000000001','Race capacity','A concurrency test event','2027-12-01','Hall','published',(select id from public.profiles where username='race_owner')),
     ('84000000-0000-4000-b000-000000000002','Race referral','A concurrency test event','2027-12-02','Hall','published',(select id from public.profiles where username='race_owner'));
    insert into public.event_ticket_settings(event_id,registration_open,capacity,price_paise) values
     ('84000000-0000-4000-b000-000000000001',true,1,0),('84000000-0000-4000-b000-000000000002',true,null,0);
    insert into public.event_referral_codes(event_id,code,discount_type,discount_value,max_redemptions,created_by)
    values('84000000-0000-4000-b000-000000000002','LAST','none',0,1,(select id from public.profiles where username='race_owner'));`);
  for (const sub of ['84000000-0000-4000-a000-000000000002','84000000-0000-4000-a000-000000000003']) {
    const db = new Client({ host:'127.0.0.1',port:55446,database:'postgres',user:'postgres',password:'postgres' });
    await db.connect(); sessions.push(db); await db.query('set role authenticated');
    await db.query("select set_config('request.jwt.claim.role','authenticated',false),set_config('request.jwt.claim.sub',$1,false)",[sub]);
  }
  const run = (event, code) => Promise.allSettled(sessions.map((db) => db.query('select public.register_event_ticket($1,$2) as id',[event,code])));
  const cap = await run('84000000-0000-4000-b000-000000000001',null);
  assert.equal(cap.filter((x) => x.status === 'fulfilled').length,1);
  assert.match(cap.find((x) => x.status === 'rejected').reason.message,/capacity is full/);
  const winner = cap[0].status === 'fulfilled' ? 0 : 1;
  await sessions[winner].query('select public.cancel_event_ticket($1)',[cap[winner].value.rows[0].id]);
  const reopened = await sessions[1-winner].query('select public.register_event_ticket($1,null) as id',['84000000-0000-4000-b000-000000000001']);
  assert.ok(reopened.rows[0].id);
  const referral = await run('84000000-0000-4000-b000-000000000002','LAST');
  assert.equal(referral.filter((x) => x.status === 'fulfilled').length,1);
  assert.match(referral.find((x) => x.status === 'rejected').reason.message,/redemption limit/);
  const count = await client.query("select count(*)::int as n from public.ticket_registrations where event_id='84000000-0000-4000-b000-000000000002'");
  assert.equal(count.rows[0].n,1);
  console.log('PASS: PostgreSQL concurrent final ticket place and final referral use; cancellation releases capacity');
} finally { for (const db of sessions) await db.end(); await shutdown(pg,client); }
