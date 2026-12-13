# Local performance and readiness follow-up

**Status: not production-ready. Desktop native zoom and real-device mobile feed remain P0 blockers.**

## Scope and environment

Node 24, Next.js production build, disposable seeded Postgres/Supabase fixture (25 ms configured upstream delay), headless Chromium with software rendering. No production data or infrastructure was changed. CSS viewport emulation is not native page zoom or physical mobile pinch zoom.

## Changes in this pass

- `components/home/StreamItem.js`: memoize unchanged rows; retain updates to post identity, reaction state, permissions and callbacks.
- `tests/home-stream-memo.test.js`: verify unchanged parent update skips card render while changed reactions and row identity do not.
- `lib/actions/campus.js`, `lib/actions/club-requests.js`, `lib/actions/communities.js`, `lib/actions/moderation.js`, `lib/actions/social.js`: specify immediate expiry for tagged cache invalidation to preserve read-after-write behavior and avoid the Next.js single-argument deprecation.
- `tests/data-public-cache.test.js`: assert immediate-expiry cache invalidation.
- `scripts/dev/home-feed-depth-check.mjs`: parse the loaded count rather than the total, and record optional screenshot failure without discarding the test report.

Earlier uncommitted work on this branch was preserved; the file list above is limited to this pass.

## Measurements

The repository asset tool measures unique initial HTML-referenced assets in a seeded production build, gzip-compressed locally; it is not Next.js First Load JS or a real-user load metric. Values below are exact bytes of initial JavaScript, before → after. Fixture data may change HTML sizes between runs.

| Route | JS gzip before | JS gzip after | JS raw before | JS raw after |
|---|---:|---:|---:|---:|
| Login | 161223 | 161223 | 531424 | 531424 |
| Legal | 154116 | 154116 | 508006 | 508006 |
| Timetable | 148111 | 148111 | 493451 | 493451 |
| Home | 232933 | 233020 | 746766 | 747020 |
| Campus hub | 192124 | 192124 | 626882 | 626882 |
| Noticeboard | 199901 | 199901 | 652588 | 652588 |
| Explore | 225254 | 225254 | 712118 | 712118 |
| Communities | 199916 | 199916 | 652609 | 652609 |
| Marketplace | 200639 | 200639 | 655661 | 655661 |
| Gigs | 199780 | 199780 | 652233 | 652233 |
| Clubs | 200704 | 200704 | 654639 | 654639 |
| Notifications | 193635 | 193635 | 630985 | 630985 |
| Chat list | 194680 | 194680 | 633612 | 633612 |
| Profile (own) | 218098 | 218098 | 703150 | 703150 |
| Settings | 210674 | 210674 | 679778 | 679778 |

The largest initial JS chunk in the sampled graph was 229,052 raw / 71,519 gzip bytes. The shared CSS chunk measured 360,915 raw / 55,075 gzip bytes. Memoization is a render-work optimization, not a bundle-size reduction; Home increased by 87 gzip bytes. React test: 1 render → 1 after an unchanged parent update (the unmemoized component would render twice); changed reactions and row objects still update.

## Verification and limitations

- Node 24 `npm run verify`: lint, critical OAuth type check, SW consistency, disposable DB migration/audit and tests passed; 221 test files / 1,765 tests. Production build passed.
- The fixture paging script passed loaded-count, 10→20→30 pagination, ordering, no duplicate, and insertion retention checks; its optional screenshot timed out. It uses a desktop viewport, not a mobile device.
- Mobile-emulated Playwright/axe on Home, one community detail, events and timetable reported no WCAG 2 A/AA violations. Home, community and events logged profile-photo 503s and 404 Realtime WebSocket handshakes from incomplete fixture services. Thus clean network/console and production media paths are **not verified**.
- All `*-preview` routes were checked in the prior pass and returned 404 on a production build. No authenticated real Supabase, payment, QR camera or real upload integration was tested.
- Full `lib/` checkJs remains incomplete: an exploratory run produced 231 diagnostic lines, including absent Node type declarations and mismatched inferred shapes. The existing strict check only covers OAuth helpers; `jsconfig.json` is not globally checkJs-enabled.
- The current production CSP enforces structural directives (including same-origin form actions); the broader policy is report-only, without a reporting endpoint. HSTS omits subdomains pending their audit. The limiter rejects missing keys and fails closed on backend failure for its existing callers. Authentication, payment and check-in do not use this limiter; no new protection for them is claimed. Checkout/CSP integration still requires validation.
- Prior route/layout fixes remain preventive. No controlled native Chrome/macOS zoom reproduction, GPU trace, actual 60fps/CLS proof, loaded variable-height production images or real mobile-device test is available. Neither P0 can be closed from emulation.
- The live Supabase security probe was deliberately not run. Reconcile the known historical migration discrepancies before any database push; do not deploy based on this report.

## Subsequent code-level work (not device sign-off)

- Card-level content-visibility was removed after a report of disappearing content while scrolling; loaded cards remain painted. Thumbnails use a reserved aspect-ratio frame, GIFs specify lazy/async loading, and the composer no longer collapses on scroll, avoiding repeated whole-feed reflow. Attachment metadata reads are concurrency-limited to avoid request bursts. Attachment-list availability is not known until its authorized near-viewport fetch, so this does not eliminate every possible layout shift.
- Home follow-state enrichment now overlaps independent rail/count work. Event ticket, organizer, associated-club and related-event reads start together only after the draft visibility check; private reads remain session/RLS scoped. Notification actor and feed post hydration still depend on IDs from their preceding read.
- These are preventive code changes, not a reproduced root cause or proof of a fix. Native desktop zoom, real-device mobile scrolling, production media and Razorpay/CSP behavior remain release-sign-off work. No fixture or live environment was used for this edit pass.
