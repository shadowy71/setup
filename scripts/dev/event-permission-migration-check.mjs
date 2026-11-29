/** Verify real 087 rows and history survive the 088 migration. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { startDatabase, shutdown, migrationFiles, migrationsDir } from './harness.mjs';
const { pg, client } = await startDatabase({ port: 55445, database: 'event_access_migration', dataDirName: 'event-access-migration' });
try {
  const files = await migrationFiles();
  const migration = '20261129000003_088_event_scoped_permissions.sql';
  for (const file of files.filter((name) => name < migration)) await client.query(await readFile(path.join(migrationsDir, file), 'utf8'));
  await client.query(`select set_config('request.jwt.claim.role','service_role',false);
    insert into auth.users(id,email) values
      ('89000000-0000-4000-a000-000000000001','migration.owner@pccoepune.org'),
      ('89000000-0000-4000-a000-000000000002','migration.viewer@pccoepune.org');
    select set_config('request.jwt.claim.sub','89000000-0000-4000-a000-000000000001',false);
    select public.complete_profile('migration_owner','Migration Owner','Computer Engineering','Third Year');
    select set_config('request.jwt.claim.sub','89000000-0000-4000-a000-000000000002',false);
    select public.complete_profile('migration_viewer','Migration Viewer','Computer Engineering','Third Year');
    insert into public.events(id,title,description,starts_on,location,status,created_by)
      values('89000000-0000-4000-b000-000000000001','Migration Event','Migration test event','2027-12-01','Campus','published',
        (select id from public.profiles where username='migration_owner'));
    select set_config('request.jwt.claim.sub','89000000-0000-4000-a000-000000000001',false);
    select set_config('request.jwt.claim.role','authenticated',false);
    select public.set_event_rsvp_access('89000000-0000-4000-b000-000000000001','migration_viewer',true);`);
  await client.query(`insert into public.event_registrations(event_id,user_id,status)
    select '89000000-0000-4000-b000-000000000001',id,'going' from public.profiles where username='migration_viewer'`);
  const before = await client.query('select * from public.event_rsvp_access');
  const registrationsBefore = await client.query('select * from public.event_registrations');
  await client.query(await readFile(path.join(migrationsDir, migration), 'utf8'));
  await client.query(await readFile(path.join(migrationsDir, '20261129000004_089_event_permission_picker.sql'), 'utf8'));
  const after = await client.query('select * from public.event_rsvp_access');
  assert.deepEqual((await client.query('select * from public.event_registrations')).rows, registrationsBefore.rows);
  assert.equal(after.rows.length, 1);
  for (const key of ['event_id','user_id','granted_by','granted_at']) assert.deepEqual(after.rows[0][key],before.rows[0][key]);
  assert.equal(after.rows[0].permission, 'view_rsvps');
  const audit = await client.query("select count(*)::int as n from public.audit_logs where action='event_rsvp_access_granted' and target_id='89000000-0000-4000-b000-000000000001'");
  assert.equal(audit.rows[0].n, 1);
  await client.query("select set_config('request.jwt.claim.sub','89000000-0000-4000-a000-000000000002',false)");
  assert.equal((await client.query("select public.can_view_event_rsvps('89000000-0000-4000-b000-000000000001') as allowed")).rows[0].allowed, true);
  console.log('PASS: 087 grant identity, timestamp, attribution, history and RSVP visibility survive migrations 088 and 089');
} finally { await shutdown(pg, client); }
