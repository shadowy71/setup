# Ticket registration and reservation expiry

Tickets are separate from legacy `event_registrations` RSVPs and the RSVP
capacity trigger. Migration 091 introduced opt-in ticket registration for
onboarded PCCOE student accounts. Migration 092 adds expiry; migration 093 adds opt-in verified visitor participation and an advisory price preview; these migrations do not change
legacy RSVP records. External registration defaults off. Owners and Super
Admins configure tickets; `view_dashboard` and `manage_referrals` expose only
aggregates, not ticket-holder identities. Ticket records remain private to the
participant. A zero-payable registration is confirmed; a positive amount remains `pending_payment` until a captured test payment is verified server-side.

## Reservation policy

A paid reservation lasts **15 minutes**, fixed by migration 092. Database
`clock_timestamp()` starts the clock on insertion, after admission has acquired
the event settings lock. The caller cannot supply or change the expiry. For
existing pending rows, the migration backfills `created_at + 15 minutes`;
those already overdue are treated as expired immediately. Confirmed free
registrations have no expiry. At `expires_at`, a pending reservation no
longer holds a ticket place or referral use. Its historical price and referral
snapshot remain intact; a later registration revalidates the then-current
price and referral terms. A retry before expiry returns the same active
registration without resetting its clock. A cancelled or expired registration
cannot be reactivated; a new registration requires available capacity and
referral use. The UI countdown uses browser time and is informational only.

Registration, cancellation and capacity/settings updates acquire the event's
settings row before updating its overdue pending rows; referral configuration
is locked only after the event lock in registration. This serializes admission,
expiry, cancellation and the referral-use count for each event. There is no
counter to decrement: capacity and referral uses are counts of active rows.
Conditional status transitions are idempotent. If a registration attempt fails,
its cleanup rolls back too; a later valid attempt will reprocess overdue rows
under the lock. Dashboard and referral aggregates treat overdue pending rows
as expired even before their status has been materialized. Audit entries record
event, number expired, processing time and whether expiry was on-demand or by
batch, without participant details. On-demand expiry may process all overdue
rows for one event in one transaction; very large events may require tuning.

`expire_ticket_reservations_batch(limit)` is service-role-only, validates a
limit of 1–500, locks at most one event per call with `SKIP LOCKED`, and
updates at most that many overdue rows. It cannot accept ticket IDs or arbitrary
statuses. A zero return can mean no work **or a busy event skipped by another
worker**; retry later. No scheduler or HTTP endpoint is configured in this
phase. Untouched historical rows can stay physically pending until a relevant
transaction or authorized batch runs, although they do not block admission or
count in aggregates. Operators must provision, authenticate, monitor and test a
worker before claiming background cleanup is operational. The existing
`vercel.json` has daily backup/storage jobs. Vercel Hobby cron is limited to
once daily with up to 59 minutes scheduling imprecision; a frequent schedule
would fail deployment: https://vercel.com/docs/schedules/cron-jobs/usage-and-pricing

## Razorpay test-mode payments (migration 095)

Configure server-only `RAZORPAY_TEST_KEY_ID` (must start `rzp_test_`),
`RAZORPAY_TEST_KEY_SECRET`, `RAZORPAY_TEST_WEBHOOK_SECRET`, and the existing
`SUPABASE_SECRET_KEY` for the service-only payment RPCs. The test key ID is
sent to Checkout; neither secret is sent to the browser. Configure a **Test
mode** webhook at `/api/payments/razorpay/webhook` for `payment.authorized`,
`payment.captured`, `payment.failed` and `order.paid`, and enable automatic
capture in Razorpay Test mode. A public HTTPS endpoint is required for actual
webhook delivery. Live keys are rejected. Never use this setup for live money.

An authenticated owner starts payment for their own unexpired pending ticket.
The server reserves one attempt per registration, derives INR amount from the
stored ticket, and creates one Razorpay order with a unique receipt. If order
creation or binding has an ambiguous timeout, retries **do not create another
order**: the attempt stays `creating` and the organizer must reconcile the
receipt/order in the test dashboard and database through an authorized operator.
This is fail-closed; there is no automated repair UI. Checkout callback
verification uses the stored order ID and API secret for HMAC, then fetches the
payment from Razorpay. Webhooks are HMAC-verified against raw bytes, and the
server fetches authoritative provider payment data before invoking the same
service-only database RPC. Event IDs are deduplicated transactionally. Captured
amount, currency and order must match; authorization alone cannot confirm.

Confirmation, expiry and cancellation serialize under the event settings lock.
A captured payment arriving after cancellation/expiry, or with an amount or
currency mismatch, becomes `refund_required` with a reason and registration
status. It never reopens capacity or issues a pass. Payment viewers see the
exceptions; payment managers who also have view access can mark a case reviewed,
which **does not refund it**. No automatic refund exists. Paid confirmed
registrations cannot be self-cancelled; contact the organizer for reconciliation.
The application stores provider identifiers but not full webhook payloads or
payment-method details. Treat its encrypted backups as sensitive.

A timeout when fetching the provider API or persisting a webhook returns a
non-success response so Razorpay retries. Existing captures are idempotent and
later failed/authorized deliveries do not regress a confirmed outcome. Configure
and test webhook-secret rotation explicitly; this implementation accepts one
secret at a time, so old retries need the prior secret restored or a reviewed
rotation procedure. Records are retained; the dashboard lists up to 500.

No real Razorpay test transaction has been run from this workspace: credentials,
provider reachability and a staging HTTPS webhook must be configured and verified
before claiming end-to-end operation. Inspect for duplicate orders, verify real
test captures and callback/webhook retries, and rehearse late-capture handling.
The feature does not add live payments, automatic refunds, a scheduler or worker.

Official reference: https://razorpay.com/docs/api/orders/create/?preferred-country=IN
and https://razorpay.com/docs/webhooks/validate-test/.

The price preview is advisory: it uses the current server-side configuration and referral rules, reserves nothing, and registration revalidates everything under the event lock. It does not guarantee availability or price.

External registration uses the existing visitor account and requires Supabase Auth `email_confirmed_at`, completed onboarding and an event owner opt-in; a visitor is not granted a student role. Campus+ uses Google OAuth and does not send verification email itself. Before enabling external registration, verify that the deployment’s Supabase/Google provider actually verifies and confirms addresses, and review rate limits, account recovery and retention. No production services or credentials were configured here. Do not blindly run `supabase db
push`: previously identified remote migration-history mismatches must first be
reconciled against the actual remote schema and ledger. No remote migration or
deployment has been performed.

## Pass and check-in

Pass credentials are created lazily only for confirmed registrations and are
private bearer secrets. The QR contains only the random credential; authorized
event staff may scan it or enter the same credential manually. Event settings
are locked before registration and pass rows, so simultaneous scans are
serialized and only the first succeeds. Check-in requires `manage_checkin`,
which is independent of dashboard and RSVP permissions, and successful entries
are audited. Cancelled passes are rejected. Browser camera scanning uses the
native BarcodeDetector API; browsers without it must use the manual code.

The pass credential is stored in a private RLS-protected database table (not a
hash) so the owner can retrieve it again, and is included in the existing
encrypted backups. Access to database and backup operators can expose valid
bearer credentials; protect backups and plan rotation before operational use.
A screenshot of a pass can be used by anyone holding it, and staff should
compare the displayed attendee name with their entry policy. Printing and
viewing the pass before cancellation cannot prevent copying, but the server
always checks its current state.

### Event-specific registration questionnaire (migration 096)

Ticket registration asks for a name, college/organization and optional note, with a review step. These answers are stored on the ticket registration, not written back to the account profile or used to establish eligibility. Participants can edit their own active ticket's answers; the event owner, Super Admins and event-scoped `view_rsvps` grantees can read them in the registrations page. Check-in or payment permission alone does not reveal them. Existing registrations and clients using the original registration RPC can have no answers; the UI offers an edit for existing active tickets. Do not collect sensitive information in the free-text note. The current questions are fixed, not organizer-configurable.

Migration 096 is local only. It must be included in the production reconciliation/compatibility plan, not blindly pushed; the replacement UI depends on its column and RPCs.

## Participant CSV export (migration 097)

The event's participant page offers a CSV download to the owner, Super Admin,
or staff explicitly granted **both** `view_rsvps` and `export_registrations`.
Dashboard, check-in and payment access alone do not grant export. Both grants
are checked in the database for every request, and successful exports are
audited with the actor, event and row count, without recording participant data.
Existing export grants were previously reserved; they work only alongside the
separate RSVP viewing grant. Owners should review existing assignments before
rollout.

The file contains separate rows for ticket registrations and legacy RSVPs,
including cancelled/expired entries, account identifiers, status, timestamps,
and the answers or note provided. It does not include payment details, emails,
or pass credentials. A pending ticket past its deadline is labeled expired in
the export. The export fails instead of silently truncating beyond 10,000 rows.
CSV fields are escaped and spreadsheet formula prefixes neutralized; downloaded
files remain sensitive and must be handled accordingly. The application change
requires migration 097; reconcile migration history and verify recoverable
backups before planning a production rollout. Do not blindly replay migrations.

## Event-specific custom questions (migration 098)

Event owners and Super Admins may add up to 20 questions alongside the existing
name, college and note: short text, paragraph, single choice, multiple choice or
dropdown. Presets are editable; questions can be required, and text answers have
configurable length limits. Forms lock permanently after the first ticket
registration, including cancelled and expired registrations. Changing the form
and registration serialize on the ticket-settings row. A deferred database guard
prevents older registration RPCs from bypassing required questions; the new
wrapper saves the ticket and answers in one transaction. Participants can edit
answers for their own active tickets. Authorized RSVP viewers can see answers;
exports require both RSVP viewing and export grants and include question labels.
Avoid collecting sensitive information.

Migration 098 must be applied before this application version: the UI queries
its columns and calls its RPCs. The production migration history remains
unreconciled and backups unverified; do not blindly push or replay migrations.

## College-specific pricing (migration 099)

Organizers can set a PCCOE price and an optional separate verified visitor price.
A blank visitor price falls back to the PCCOE price, preserving existing events;
either price may be zero. External eligibility remains separately opt-in.
The database derives the category from the verified account, never the entered
college answer; coupon minimums and discounts use that category's base price.
Registration snapshots remain unchanged if the organizer later changes prices.
Migration 099 is required before the application code that uses these settings.
Migration 099 SQL was applied directly to production and its local version
recorded in migration history on 2026-11-29; older history remains unreconciled.
Production end-to-end pricing has not been tested.

## Organizer form layout (migration 100)

Event owners and Super Admins can choose the classic registration form or a
one-question-at-a-time guided ghost layout inspired by onboarding. Classic is
the default for existing and new settings. Changing layout affects presentation
only, is audited, and remains possible after registrations exist. Both layouts
use the same authoritative registration, coupon, identity and questionnaire
validation; answers are not saved to browser storage. Migration 100 was applied
directly to production and its local version recorded in migration history.
Older migration history remains unreconciled; do not blindly replay or push migrations.
