# Event-scoped permission foundation

This is an RSVP, authenticated PCCOE and opt-in verified visitor ticket registration and event-access foundation, including test-mode payment records and reconciliation, but not live payments or registration exports. The owner and an active Super Admin have every
recognized capability for the event. Other active users need an explicit grant
for that event. Capabilities do not imply one another; own-RSVP access is a
separate pre-existing policy.

| Capability | Meaning and enforcement | State |
| --- | --- | --- |
| `view_dashboard` | Opens `/campus/events/[id]/dashboard`; `event_ticket_summary` returns aggregate ticket status counts. It grants no participant data. | Operational, aggregate dashboard |
| `edit_event` | Edits allowed event detail fields. `events_update_scoped` RLS, `guard_event_editor_fields`, `saveEvent`, `saveEventDetails`, edit page, attachment API `visibleEvent`, and `event_claim_draft`/`event_retire_attachment` RPCs check it. Non-owner editors cannot change status, capacity, club association, ownership or other non-allowlisted fields. | Operational |
| `view_rsvps` | Reads the event's RSVP rows via `event_registrations_select_assigned`, `can_view_event_rsvps` and the registrations page. It does not grant management. | Operational, legacy RSVPs only |
| `manage_rsvps` | `manage_event_rsvp` changes an RSVP status by known ID and respects existing capacity triggers; its action and registrations UI use the RPC. It does not grant read access; viewing the UI also requires `view_rsvps`. | Operational, legacy RSVPs only |
| `manage_referrals` | Event-scoped configuration via `event_referral_codes` RLS, `save_event_referral_code` RPC and the referral administration page. `event_referral_stats` returns aggregate active and cancelled use counts without participant identities. | Operational for eligible authenticated ticket registrations |
| `view_payments` | Reads event-scoped payment and refund-required records through `event_payment_admin_list`. Does not grant management. | Test mode |
| `manage_payments` | Can mark an exception reviewed through `mark_event_payment_reviewed`; the UI additionally requires `view_payments`. Does not issue a refund. | Test mode |
| `manage_checkin` | Authorizes `check_in_event_ticket` and the check-in page independently of dashboard access. Staff receive only the name on successful entry. | Operational for confirmed free and verified test-paid tickets |
| `export_registrations` | No registration export exists. | Reserved |
| `manage_event_access` | Stored as an independent key for future use, but **does not delegate grant administration**. Grant/search/history RPCs require event ownership or Super Admin independently of this key. | Reserved |

`is_event_team_member` lets an explicitly assigned user read the event record,
including its draft, but does not authorize the dashboard or private RSVPs.
Existing platform staff and club-manager policies can still read certain event
drafts for review or club workflows. They do not grant event edits, attachment
changes or RSVP access. Student submissions remain drafts until a Super Admin
publishes or declines them; owners and ordinary event staff cannot publish them
through direct event updates. Event creation and submission paths remain in place.
The change from general staff review to Super Admin review may require an
operational handoff and sufficient Super Admin coverage.

## Grant management

The event edit page shows the team section only to the owner or Super Admin.
The search RPC requires the same authority, accepts only a 3–40-character
username prefix, returns at most 10 public profile identities and no email, and
has no anonymous grant. The browser debounces requests. The selected immutable
profile UUID is sent to `set_event_permission_by_id`; PostgreSQL authorizes it,
checks the capability and recipient, rejects self-changes, and uses a unique
primary key to make duplicate grants idempotent. `set_event_permission` and
`set_event_rsvp_access` remain username-based compatibility wrappers and resolve
the profile ID server-side. Grant and revoke changes are recorded in the
existing `audit_logs`; the event-scoped history RPC is owner/Super Admin only.

## Migration and rollout notes

Apply 086, 087, 088 and 089 in filename order using the normal migration
process. Migration 088 adds the capability column with `view_rsvps` as the
backfill/default to the existing 087 grant table; it preserves profile IDs,
grantors, timestamps and old audit records. Migration 089 adds the scoped
picker and ID-based RPC and retains the old entry points. None of these
migrations delete legacy registrations. A disposable PostgreSQL test seeds a
real 087 grant and audit record before applying 088, then checks retention.
Migration 089 is exercised by the normal migration and policy test suites.

Do not blindly roll back 088 by dropping its capability column: multiple grants
per user/event cannot fit the old primary key and non-RSVP permissions would
be lost. Before rollback, stop grant changes, back up grants and audit history,
choose how to retain non-RSVP grants externally, remove/resolve duplicates,
restore prior policies/functions in a reviewed forward migration, and verify
RSVP privacy and visibility. Rolling back 089 also requires restoring the old
username RPC body before dropping the ID-based function. Test this on a
production-like schema and backup first. No automatic rollback is provided.

These changes have only been tested against the repository's migration history
and a disposable Supabase-compatible PostgreSQL harness. Production schema drift,
actual roles/data, backup restore readiness, authentication configuration, and
performance of owner-authorized repeated prefix searches require review before
rollout. The search is bounded per request but is not a dedicated rate-limited
anti-enumeration service. No production migration or deployment has been run.
