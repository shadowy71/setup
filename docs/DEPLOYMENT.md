# Campus+ — Deployment

Everything in this document is operator work: accounts, keys, migrations, email
auth, Vercel and the first Super Admin. **No application code has to be written
or edited to deploy Campus+.**

Order of operations: Supabase project → environment variables → migrations →
auth configuration → KLIPY (optional) → Vercel → first Super Admin → verification
→ moderation handover.

---

## 1. Supabase project

1. Create a project at <https://supabase.com/dashboard> (region closest to Pune:
   `ap-south-1` / Mumbai).
2. **Project Settings → Data API**: copy the *Project URL*.
3. **Project Settings → API Keys**: copy the *Publishable key* (older projects:
   "anon") and the *Secret key* (older projects: `service_role`).
4. Keep the secret key on your machine only — it bypasses RLS and is used solely
   by the maintenance scripts (`check:env`, `seed:dev`, `role:grant`,
   `role:list`, `verify:security`).

## 2. Environment variables

```bash
cp .env.example .env.local
```

| Variable | Required | Where it comes from |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | yes | Supabase → Data API → Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | yes | Supabase → API Keys → Publishable key |
| `SUPABASE_SECRET_KEY` | scripts only | Supabase → API Keys → Secret key |
| `CAMPUS_ALLOWED_EMAIL_DOMAINS` | yes | comma-separated institutional domains, e.g. `pccoepune.org`; used to classify sign-ups, not to reject them (migration 080) |
| `NEXT_PUBLIC_KLIPY_APP_KEY` | optional | public browser key from <https://partner.klipy.com/> |
| `GIPHY_API_KEY` | legacy; retain until verified | <https://developers.giphy.com/dashboard> → Create an App |
| `GIPHY_CLIENT_ID` | optional | any non-secret app id, default `campus_plus` |
| `GIPHY_CONTENT_RATING` | optional | `g` \| `pg` \| `pg-13` \| `r`, default `pg-13` |
| `NEXT_PUBLIC_PLATFORM_NAME` | optional | display name, default `Campus+` |
| `NEXT_PUBLIC_COLLEGE_NAME` | optional | display name, default `PCCOE` |
| `NEXT_PUBLIC_LEGAL_CONTACT_EMAIL` | recommended | public mailbox shown on `/legal` for rights-holder enquiries; until set, the page states that no dedicated address has been published (the app never invents one) |
| `GOOGLE_DRIVE_CLIENT_ID`, `GOOGLE_DRIVE_CLIENT_SECRET` | backups only | existing **Drive-only** Google OAuth client (separate from the student sign-in client); see `docs/BACKUPS.md` §4 |
| `BACKUP_ENCRYPTION_KEYS`, `BACKUP_ENCRYPTION_KEY_ID` | backups only | 32-byte base64 AES key ring and the id used for new objects |
| `BACKUP_DATABASE_URL`, `BACKUP_RESTORE_DATABASE_URL` | backups only | direct Postgres connection for consistent snapshots; separate disposable restore target |
| `CRON_SECRET` | backups only | bearer token Vercel Cron sends to `/api/backup/worker` and `/api/backup/snapshot`. **Must be named exactly `CRON_SECRET`** — Vercel can only inject that name; `BACKUP_CRON_SECRET` is accepted as a legacy alias and should hold the same value |
| `BACKUP_DRIVE_REDIRECT_URI`, `BACKUP_PUBLIC_ORIGIN` | development only | local callback override; production is pinned to `https://pccoe.in/api/backup/drive/callback` |

`npm run check:env` verifies all of this, refuses placeholders, and fails if a
secret has been placed in a `NEXT_PUBLIC_*` variable. Campus+ boots without
Supabase configured and shows `/setup` with the missing pieces — it never
fabricates credentials.

## 3. Migrations

The schema lives in `supabase/migrations/` (37 ordered files: extensions and
enums, identity/roles, blocks, communities, social, moderation core, messaging,
marketplace, campus, Random, platform, auth hooks, reference data, realtime and
grants, column privileges, staff actions, marketplace hardening, function grants,
staff visibility, chat inbox, messaging live read model, the transactional backup
outbox and Drive worker state (027–028), live feed delivery (029), Realtime
channel-authorization hardening (030), club governance and its directory column
(031–032), bounded messaging/feed/Admin lookups (033–036), and the idempotent
Realtime grant repair (037)). Run `public.backup_sync_triggers()` (or re-run
migration 027) after adding new public application tables so every table stays covered
by change capture.

**Option A — Supabase CLI (recommended)**

```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

For an existing deployment, apply **every pending migration in filename order**.
In particular, 037 only reasserts function grants: it does not replace 030's
private-channel policy predicates or 031's real `communities.organization_type`
column and constraints. Running 037 alone cannot repair a database that is still
on 029, and the complete bundle below is for a new empty project, not an in-place
production upgrade.

**Option B — SQL editor (one script)**

The whole schema is committed as a single script at
**`supabase/bundle/campus-plus-schema.sql`** (~570 KB, 37 migrations). Open it on
GitHub (Raw → copy all), then Supabase → **SQL Editor → New query**, paste, Run.
No CLI, no database password, no local tooling — this is the Dashboard-only path.

The file is generated by `npm run db:bundle` and checked by `npm test`, which
fails if it drifts from `supabase/migrations/`. Apply it once, to an empty
project; every statement is new-object-only, so a second run stops on the first
existing object instead of half-applying.

When it finishes, the editor shows one result row — the install report:

| roles | permissions | role_permissions | colleges | categories | feature_flags | platform_settings | tables_with_rls | auth_triggers | verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 4 | 53 | 165 | 1 | 17 | 26 | 16 | 63 | 2 | `INSTALL OK` |

`INSTALL OK` means reference data, RLS and both `auth.users` triggers are in
place. Anything else — including a `WARNING` above the row — tells you which part
to re-run; the verdict text says so in the same message.

**Option C — SQL editor, file by file**

Paste each file from `supabase/migrations/` into the SQL editor in filename order
and run it. Do not rename or reorder the files. Equivalent to Option B, useful if
you prefer to watch each step.

Reference data included in the migrations, ready to use:

* the `pccoe` college row with the `pccoepune.org` domain,
* 4 roles and 56 permissions (including `manage_backups`) with their default role→permission mapping,
* marketplace categories, notice categories, branches, years, divisions,
* ~30 feature flags and ~16 platform settings,
* the notification/summary helper functions, realtime policies and audits.

After migrating, confirm the schema is intact:

```bash
npm run verify:db     # throwaway Postgres: applies 37 migrations + 18 suites
npm run audit:db      # static assertions: RLS, policies, grants, columns
```

## 4. Authentication configuration

Supabase dashboard → **Authentication**:

1. **Providers → Google**: enable the provider and paste the **Client ID** and
   **Client secret** from Google Cloud Console → *APIs & Services* →
   *Credentials* → *Create credentials* → *OAuth client ID* (type *Web
   application*). Add `https://<project-ref>.supabase.co/auth/v1/callback` as an
   *Authorized redirect URI* on the Google side — that hop belongs to Supabase,
   not to Campus+.
2. **Providers → Email**: turn Email **off**. Campus+ has no passwords and no
   one-time codes, so Google should be the only way in.
3. **URL configuration**: set *Site URL* to the production origin and add
   `https://<your-domain>/auth/callback` (plus
   `http://localhost:3000/auth/callback` for local work) to *Redirect URLs*.
   Sign-in returns to `/login` with an explanation if `/auth/callback` is
   missing here.
4. **Google Cloud consent screen — must be *External* for visitor sign-in.**
   The app previously recommended *Internal*, which is a hard block: an
   *Internal* consent screen only admits accounts in the college Workspace
   tenant, so a personal Gmail address never reaches Supabase at all and no
   external account can ever be created. External accounts (migration 080)
   require:

   - **User type: External**, publishing status **In production** (a *Testing*
     app admits only addresses listed under *Test users*, and caps them at 100);
   - no verification is needed while the only scopes are `openid`, `email` and
     `profile` — Campus+ requests nothing else, and adding a sensitive scope
     would require Google verification;
   - *Authorized domains* must include the production domain.

   If the college's Workspace policy forbids an External consent screen, that
   policy — not this code — is the blocker. Do not work around it by relaxing
   domain checks in the database: an institutional account is still only ever
   created for a verified address on a configured college domain.

   **Applying this is a manual, dashboard-only step.** Until it is done, external
   sign-in does not work in that deployment, even with the migrations applied.
   The Visitor role, the admin surface and the RLS rules are all live and
   correct; they simply have no external account to apply to. Do not announce
   visitor access as available before this switch is flipped.

No SMTP configuration is needed: Campus+ never sends email.

**Administration backups use a separate OAuth flow.** Student sign-in above is
untouched. The existing **Drive-only** Google OAuth client gets one additional
Authorized redirect URI — exactly
`https://pccoe.in/api/backup/drive/callback` — with the `drive.file` scope. Its
ID/secret go into `GOOGLE_DRIVE_CLIENT_ID` / `GOOGLE_DRIVE_CLIENT_SECRET`, never
into the Supabase Auth provider. See `docs/BACKUPS.md` §4.

Domain *classification* is server-side and lives in the database
(`colleges.email_domains` matched against active colleges by
`classify_institutional_email()`, invoked from the `auth.users` provisioning
trigger). It is not an allow-list that rejects sign-in: an address outside every
configured domain is admitted as an **external** account with the `visitor`
role, and an address on one is provisioned as an **institutional** account with
the `student` role. `app/auth/callback/route.js` reads that decision back from
the database and never decides it itself. Adding a second college or domain is a
row update — see §8.

## 5. KLIPY (optional; rollout not yet verified)

1. Obtain a web app key from <https://partner.klipy.com/>. Testing keys have provider-side limits. Configure appropriate content filtering in the partner panel and **disable ads** until a compliant ad rendering/tracking integration exists; unsupported ad responses currently show an error rather than silently dropping content.
2. Set `NEXT_PUBLIC_KLIPY_APP_KEY` for **Production, Preview, and Development** in Vercel project settings; it is public and inlined at build time. Do not place a secret key in it. Redeploy each environment after setting it. Use a local untracked `.env.local` for development. Do not commit values.
3. Database migration 078 is only a local draft: test against an isolated schema and inspect production drift/data before seeking separate approval to apply it. Do not blindly push the entire migration history to the existing project. Deploying the new picker before the migration will make KLIPY writes fail.
4. Verify search, trending, categories, pagination, cancellation, errors, GIF sending, old GIPHY rendering, dark/light and mobile/desktop in a preview and then production. Verify official response shapes, branding, network/CORS, and partner terms with the actual key. Keep existing GIPHY environment variables and rollback artifacts until successful production verification.

Search queries and media loads go directly from the browser to KLIPY. The public key can be used outside the application; Campus+ cannot enforce its former proxy-side search rate limit. Server-side writes remain subject to account and permission checks and normal write limits. No media is proxied or rehosted by this integration.

## 6. Vercel

1. Import the repository (Framework preset: **Next.js**, build `npm run build`).
2. Add the environment variables from §2 for **Production**, **Preview** and
   **Development**. All `NEXT_PUBLIC_*` values are inlined into the
   browser bundle; never use them for secrets.
3. Deploy, then visit `/` — it routes to `/login`, `/setup` or `/home`
   depending on configuration and session state.
4. Local production check:

   ```bash
   npm install
   npm run build
   npm run start
   ```

The student application still needs no background service. The **backup
subsystem does**: `vercel.json` schedules `/api/backup/worker` (incremental
outbox drain) and `/api/backup/snapshot` (full snapshot) **once each per day**,
both protected by the `CRON_SECRET` bearer token (`BACKUP_CRON_SECRET` is also
accepted). Vercel's Hobby plan rejects more frequent cron expressions at deploy
time, so for a shorter RPO use a Pro-plan cron (`*/5 * * * *`) or an external
scheduler, or run `npm run backup:worker -- --loop` and `npm run backup:snapshot`
from a trusted host. Nothing on a student request path calls Google Drive. See
`docs/BACKUPS.md` §5. Super Admins can also **process the queue from
Admin → Backups** without a terminal or a cron hit; that path is authorized by
`manage_backups`, not by the cron secret, and shares the same run lease.

The installable offline timetable needs **nothing** here: no environment
variable, no `vercel.json` entry, no dashboard switch. Its service worker is a
static file under `/timetable` and both headers it depends on
(`Service-Worker-Allowed: /` and `no-cache` for `/timetable/sw.js`) are emitted by
`next.config.mjs`, which travels with the build. Its manifests, its snapshot
route and its offline shell are public like the timetable page itself, and it
reads no secret — so there is no Preview/Production variable to add and no
permission to grant. The only preconditions are the platform's own: HTTPS (this
deployment has it) and one online visit per batch to save it.
See `docs/TIMETABLE-OFFLINE.md` §10.

## 7. First Super Admin

Roles are database rows, so the very first one is granted from the command line
(the same audited RPC the admin UI uses):

```bash
# 1. Sign in once with the institutional address (so the account exists).
# 2. Grant the highest role:
npm run role:grant -- --email you@pccoepune.org --role super_admin

# Inspect:
npm run role:list
```

Afterwards use the application: **Admin → Users → Grant role**. `grant_role()`
refuses to grant `student` (it is the default) and requires the `assign_roles`
permission. Moderator and Admin accounts are created the same way — never by
editing an environment variable or a hardcoded list.

Development accounts created by the seeder (`npm run seed:dev -- --confirm`) are
clearly labelled (`dev_arjun`, `dev_meera`, `dev_kabir`, `@… (dev seed)`) and are
dev-only; they must not exist in production.

## 8. Platform configuration (runtime, no deploy)

Admin → Settings (permission `manage_platform_settings`):

| Setting | Default | Meaning |
| --- | --- | --- |
| `allowed_email_domains` | `["pccoepune.org"]` | domains that may sign in |
| `marketplace_approval_mode` | `post_moderation` | publish immediately vs. staff approval first |
| `moderate_community_submissions` | `{resource:false, opportunity:false}` | send student submissions to review |
| `username_change_cooldown_days` | `30` | cooldown between username changes |
| `feed_marketplace_highlights` | `true` | include marketplace in the home feed |
| `random_session_max_minutes` | `60` | hard cap on a Random session |
| `random_retention_days` | `90` | retention before purge (reported sessions kept) |
| `announcement_banner`, `support_contact` | empty | optional Home banner and help address |

Feature flags (Admin → Feature flags) switch whole modules on and off —
`feed`, `discussions`, `polls`, `communities`, `group_chat`, `direct_messages`,
`gifs`, `random_chat`, `marketplace`, `gigs`, `free_stuff`, `deals`, … and more
for campus modules. Disabling one hides the surface and its actions.

### Role permissions and operator-only operations

After migration 101, active Super Admins with `manage_permissions` and
`manage_role_authority` can edit student, moderator and admin role mappings in
Administration → Permissions. Each actual change is audited. Direct client
writes to mappings and role/permission definitions remain blocked. Visitor, External Contributor, custom and Super Admin
role mappings are protected, and grants that exceed a role's authority are
rejected by the database. Visitor publishing access is managed per account.
Migration 101 changes no existing mappings and must be applied before deploying
the editor. Review existing production migration drift before applying it; do
not blindly push the complete migration history.

Other configuration changes remain operator-only. The examples below require
review and must not be run verbatim as a batch:

```sql
-- a) Change which permissions a role holds
insert into public.role_permissions (role_key, permission_key)
values ('moderator', 'manage_events')
on conflict do nothing;

delete from public.role_permissions
 where role_key = 'moderator' and permission_key = 'manage_events';

-- b) Create a custom role (rare; rank decides authority)
insert into public.roles (key, label, description, rank, is_system)
values ('coordinator', 'Coordinator', 'Department event coordinator.', 15, false);

-- c) Approve a community-submitted resource or opportunity
--    (the status column is intentionally not client-writable)
update public.official_resources
   set status = 'published', approved_by = <admin profile uuid>, published_at = now()
 where id = '<resource uuid>';

update public.opportunities
   set status = 'published', approved_by = <admin profile uuid>, published_at = now()
 where id = '<opportunity uuid>';
```

Everything else — names, categories, official notices, events, deals, campus
information, settings and flags — is editable inside the application.

## 9. Verification before handing over

```bash
npm run check:env             # configuration complete, no secret in NEXT_PUBLIC_*
npm run verify                # lint + migrations + audit + tests
npm run db:bundle -- --check  # committed SQL bundle matches the migrations
npm run backup:verify-restore # offline snapshot + incremental restore test
npm run verify:security       # live probe with the public key
npm run build                 # production build covers every route
```

Then walk through the operator checklist (§9 of `docs/SECURITY.md`) and confirm
the empty states: a fresh database shows "nothing here yet" everywhere instead of
sample or invented content.

## 10. Operations

* **Moderation**: `/moderator` — report queue, marketplace review, Random reports,
  content actions, audit history. All human, all audited.
* **Administration**: `/admin` — users, roles, permissions (Super Admin editor; restricted roles protected),
  reports, official content, marketplace, events, settings, feature flags, audit
  logs and real operational counts.
* **Official content**: notices, events, campus information and deals are created
  in the UI by staff whose roles hold the matching permission; every row stores
  `created_by`, `updated_by`, `published_at` and `status`.
* **Suspensions and bans**: Admin → Users → *Change account status*, with a reason
  that is recorded in the audit log and shown to the student on
  `/account-status`.
* **Backups**: Supabase's platform backups remain the primary recovery tool. A
  separate encrypted Drive copy of schema `public` is written asynchronously by
  the backup worker; see **Admin → Backups** and `docs/BACKUPS.md`. It is not
  complete disaster recovery: Auth, Storage, secrets, roles and cron config are
  not included and must be reprovisioned.
* **Retention**: `purge_random_data(retention_days)` clears expired Random
  sessions. Run it from the SQL editor (or a scheduled query) if you want the
  data minimised on a timetable.

## 11. Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `/` shows `/setup` | Supabase environment variables missing or still placeholders | set them in `.env.local` **and** Vercel |
| Signed in, but the account is a Visitor and cannot post | the Google address is not on any active college domain | expected; a Campus+ administrator can grant individual publishing permissions in **Admin → External Users**. Check `colleges.email_domains` if the address *should* be institutional |
| A visitor notice never appeared after signing in | the account is institutional, or the 2-minute indicator cookie was already consumed (refresh, second tab) | expected; it is deliberately once-per-sign-in. Sign out and in again to see it |
| External sign-in never reaches Supabase | the Google consent screen is still *Internal* | set it to *External* (§4.4); this is a dashboard change, not a code change |
| Google shows "redirect_uri_mismatch" | Supabase's callback is not an authorized redirect URI in the Google OAuth client | add `https://<project-ref>.supabase.co/auth/v1/callback` (§4) |
| Sign-in returns to /login with "could not complete the sign-in" | `/auth/callback` is missing from the Supabase *Redirect URLs*, or the PKCE verifier cookie was lost | add both callback URLs (§4) and start again from /login |
| "Continue with Google" says sign-in is not configured | the Google provider is not enabled in Supabase | add the client ID and secret (§4) |
| GIF search says "not configured" | `NEXT_PUBLIC_KLIPY_APP_KEY` missing at build time | configure the public web key and redeploy |
| Moderator page shows the lock notice | the account holds no moderation permission | `npm run role:grant -- --username <name> --role moderator` |
| Admin action returns "you do not have permission" | UI gate passed but the database disagreed | expected: the database is authoritative. Check the role's permission mapping (§8a) |
| Build fails on a missing env var | only the public Supabase pair is required at build time | set `NEXT_PUBLIC_*` in Vercel for all environments |
