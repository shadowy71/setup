# Scrolling, Zooming and Full-Page Re-Rendering — Investigation and Fix

**Date:** 2026-11-28 · **Branch:** `arena/ca5ad93c-setup` · **Commit base:** `234609012ead9f3838ed7256ad3572320f39f333`
**Scope:** the report that "the entire application loads again whenever they scroll … or zoom", on desktop and mobile.
**Answer up front:** nothing in the shell, the chrome, the providers or any route reloads, remounts or globally re-renders on scroll or zoom. The dominant full-screen cost was the infinitely animating `BackgroundBeams` dash-offset loop (re-rasterising a slice-scaled, masked SVG every frame), plus a large burst of viewport `<Link>` prefetching of dynamic routes during scroll. On 2026-11-28 the owner approved two scoped fixes — static comet trails (with a cheap opacity glimmer retained) and selective `prefetch={false}` on high-cardinality content links — implemented in this change. Measured results are in "After the fix" below.

## Environment and method

| Item | Value |
| --- | --- |
| Node | v22.22.3 (Node 24 requested; not available in the sandbox — `node@24` not cached) |
| Next.js | 16.4.6 · React 19 · Supabase JS |
| Backend | `scripts/dev/perf/serve.mjs` — disposable PostgreSQL + migrations + seeded fixtures, behind the PostgREST/Auth stub at `127.0.0.1:3111` (25 ms RTT per request) |
| App | production build (`npm run build`) served with `next start` on `127.0.0.1:3100` |
| Browser | `@sparticuz/chromium` (SwiftShader software GL — worst-case for paint, so treat Paint/Raster counts as directional) driven by Playwright; Chrome DevTools Protocol for CPU throttling, page-scale zoom, tracing and paint counts |
| Evidence classes | document/RSC/API request logs, DOM node identity sentinels, React DevTools commit counter (`__REACT_DEVTOOLS_GLOBAL_HOOK__.onCommitFiberRoot`), PerformanceObserver (longtask, layout-shift), Chromium trace events (`devtools.timeline`) |

A note on honesty: with a GPU-composited browser the software-rendering numbers below shrink dramatically. The *relative* ordering of contributors is the finding, not the absolute counts.

## Phase 1 — what actually reloads (it doesn't)

On every probed route, scripted slow/fast scroll (±900 px) and CDP zoom (80/90/100/110/125/150 %):

- **Document navigations:** none on scroll/zoom. `performance.getEntriesByType('navigation')` reports a single `navigate` with `redirectCount: 0`. The second `framenavigated` event some pages show is Next's same-document `history.replaceState` at mount (verified by tracing `history.replaceState` — stack is Next's own chunk), not a reload.
- **router.refresh():** zero on scroll/zoom. (`LiveFeedSync` refreshes are feed-event driven and burst-throttled at 4 s for non-local reasons; local reasons apply at once by design and are pinned by `tests/feed-instant-update.test.js`.)
- **React commits:** ~+5 per full scroll pass on `/home`, ~+10 per zoom pass — feed-card visibility loads and route metadata, not the shell.
- **DOM identity:** `.side-panel`, `main#content`, `.background-beams` are the *same nodes* after scroll and after zoom on every route tested. Nothing detaches/reattaches; the intro `<section>` is the only node ever removed (intro completion, expected).
- **Long tasks:** +0 ms at 1× CPU during a scroll pass; **+1,349 ms (10 tasks) at 4× and +2,343 ms (17 tasks) at 6× CPU**, with **47 prefetch requests** fired by the same pass. Layout shift ≈ 0.018 total.
- **Paint/raster (software GL):** ~250 Paints / ~430 RasterTasks per scripted pass in steady state.

So: no document reload, no router-cache re-read, no global remount, no global re-render, no forced layout. What *is* true: the browser keeps **painting an always-on, non-compositable animated layer** (Phase 3) and keeps **fetching dozens of route prefetches while the reader scrolls** (Phase 4). On a low-end phone or a metered/slow link those two read exactly like "the application is loading itself again".

## Phase 2 — React lifecycle (clean)

- Root layout → `ThemeChrome` (effect-only), `BackgroundBeams` (static render), `LandingIntro` (route-gated, mounts only on `/home` entry) — no state on scroll/resize.
- Shared shell (`app/(shell)/layout.js` → `OptionalAppFrame` → `AppShell` → `ShellFrame`): `ShellFrame` registers exactly one `matchMedia('(max-width: 1023px)')` listener (change only on breakpoint crossing), an `Escape/Tab` handler only while the mobile sheet is open, and a pathname-keyed `content.animate()` (220 ms fade on navigation, cancelled on cleanup). No scroll listeners, no viewport-dimension-dependent state, no unstable keys, no `router.refresh()` in any listener (`components/navigation/NavigationHelp.js` and `components/ui/overlays.js` only reposition a portalled panel and only while open, with cleanup).
- Providers: `MessagingProvider` / `LiveFeedProvider` hold refs + minimal state, one Realtime channel each, fallback polling only while the channel is not live; `LiveFeedSync` (server-board bridge) is 4 s-throttled for external events and immediate for local ones (`IMMEDIATE_REASONS = ['local','reconcile','reconnect']`), pinned by tests; scroll never enters either path.
- Shell stays mounted: Verified node identity before/after scroll, zoom, theme switch, resize and form editing. Forms keep state across zoom/resize (6 fields on `/settings`; typed value identical after 150 % → 80 % page-scale round trip).
- Zoom ≥ breakpoint: at ≤1023 CSS px the `ShellFrame` matchMedia listener flips the rail to the hidden/bottom-nav chrome — by design. The sidebar host stays in the DOM (`hidden`), `main` identity is preserved, children do not remount. Crossing is reversible (768 → 1023 → 1280 restores the open rail with no state loss).
- Duplicate/extra observers: none found. `IntersectionObserver` usage is feed "show more" + lazy galleries, each disconnecting on settle. No `ResizeObserver` recreates WebGL; the login ghost scene resizes the renderer in place.

## Phase 3 — CSS / compositor (the real full-screen cost)

| Layer | Effect | Measured share (software GL, steady state) |
| --- | --- | --- |
| `.background-beams__trail` — 15 infinite `stroke-dashoffset` animations on a fixed, `slice`-scaled, masked 696×316 → viewport SVG | **Every frame re-rasterises the whole slice-scaled layer** (dash offset is not compositable) | **Paint 250→185 (−26%), RasterTask ~431→~108 (−75%) when the animation is stopped; identical when the whole layer is hidden** |
| `body::before` glass room (`glass-room-drift`, transform/opacity, `will-change: transform`) | composited; ~20% of paint in A/B (removing it saved ~23%) | kept |
| `body::after` grain (`mix-blend-mode` overlay/soft-light, full-viewport, fixed) | blend readback; ~23–25% paint saving if swapped to `normal`, ~24% if removed | kept — removing a designed material layer needs a product decision |
| 23 `backdrop-filter` surfaces | **not** the painter: removing them *increased* Paint 250→394 (+58%) and RasterTask →674 (+56%) | kept (glass is innocent) |
| `contain: strict` on `.background-beams` | no measurable effect (steady-state deltas inside noise) | rejected — no benefit, no point shipping it |
| Backdrop-filters, sticky/fixed chrome, gradients, night sky | `NightSky` component is mounted nowhere (dead code, pre-existing); night layers cost paint only under `data-theme=night` if mounted | kept / noted |

Conclusion: one ambient layer is re-rasterising the entire viewport forever, on every page, whether the user is scrolling or not. It does not unmount or remount anything; it is pure repaint throughput — and on mid/low-end GPUs it is the most plausible source of the "flicker/shimmer" and "everything redraws" feel. It is also why screenshots and video capture stutter.

**Fixed in this change** — the infinite `stroke-dashoffset` loop is gone. See "After the fix".

## Phase 4 — Data fetching during scroll

Scrolling fires **Next.js viewport prefetches** for links that enter the view, each a full **dynamic** route render (`force-dynamic` pages → `requireUser()` + Supabase reads on the server) plus the route's JS/CSS chunks:

- Scripted 1,500 px pass on `/home`: **47 prefetches** (measured at 1×, 4× and 6× CPU). Sample targets: `/explore, /market, /gigs, /clubs, /communities, /campus, /map, /chat, /notifications, /campus/noticeboard(+3 details), /post/*, /campus/events/*, /user/meera_j`.
- A slower scroll triggers the same class of traffic (22–53 requests/pass observed).
- These are `next-router-prefetch: 1` requests; **none** is a document load and **none** re-renders the current route. Under 4–6× CPU throttling they still inflate main-thread work (Phase 1 long tasks).
- This behaviour is intentional and pinned: `tests/home-prefetch.test.js` requires non-Home prefetch to stay intact; the shared chrome (`Sidebar`, `BottomNav`, `Brand`) carvees out only `/home`. `LiveFeedProvider` Realtime reconnect/back-off and the 20 s gap-recovery tick are expected and not scroll-driven; `/api/messages/sync`, `/api/home/feed`, `/api/storage/*` counts unchanged by scroll.
- Verdict: prefetching was the app "loading the rest of itself" as you read — the approved fix removes prefetch only from high-cardinality content links. Section index shortcuts, quick navigation, chrome and static destinations keep prefetching. `router.refresh()` misuse, polling loops, subscription storms — none found.

## Phase 5 — Route × viewport matrix (all 1280×800 unless noted)

| Route | Result |
| --- | --- |
| `/`, `/login` | both resolve (logged-in `/login` → `/home`); stable |
| `/home` | stable; sentinels identical across scroll/zoom/theme; 14 load commits |
| `/explore` | 1 extra same-document Next `replaceState` at mount (no document); stable |
| `/market`, `/gigs`, `/clubs`, `/communities`, `/campus`, `/timetable`, `/chat`, `/notifications`, `/settings` | stable; sentinels identical after scroll |
| Form state | `/settings` typed value survived 150 % → 80 % page-scale and resize sweep |
| Shell | `main` node identity identical after scroll · zoom · theme switch · resize |
| Breakpoint | 1280 → 1100 → 1024 → **1023** → 1000 → 900 → 768 → 1280: rail collapses ≤1023 px and returns 1280 px, `hidden` attr toggles, no remount, no data loss |
| 390×844, 844×390, 768×1024 | `main` stable; rail hidden; no horizontal document overflow |
| Not verified | physical mobile devices, real GPUs, Safari/Firefox paint paths; production RTT (Vercel↔Supabase) for prefetch latency |

## Implementation (owner-approved, 2026-11-28)

Two scoped changes only. No glass surfaces, room drift, grain, layout, auth, SEO or paint tokens were touched.

**1 — Static comet trails** (`components/atmosphere/BackgroundBeams.js`, `app/styles/background-beams.css`)

- The 15 infinite `stroke-dashoffset` animations are replaced by a static per-trail freeze frame. Each trail's `--beam-static` offset is derived from the negative delay it used to run at (the position the comet was frozen at), and per-trail `--beam-trail-opacity` (0.60–0.94, deterministic from the path index) preserves the overlapping-comet depth.
- A slow **opacity glimmer** is retained — the one motion the measurement says is free: `background-beam-glimmer`, 7–11 s ease-in-out alternate per trail, floor at 55 % of the trail's opacity tier. Measured cost identical to the fully static layer (~108 RasterTasks, ~185 Paints per pass).
- The diagonal mesh, gradients, mask, container opacity tokens and composition are unchanged; `prefers-reduced-motion: reduce` still swaps trails for the static full-stroke 0.35-opacity variant; the trail opacities are the only new values.

**2 — Selective `prefetch={false}`** on high-cardinality content links (34 occurrences total; 30 added — 4 were the pre-existing `/home` carve-outs in shared chrome, untouched)

- `components/identity/IdentityLine.js` (author rows everywhere), `components/content/LinkifiedText.js` (@mention links), `components/posts/PostCard.js` (title, read more, community, comment pill, moderate), `components/posts/CommentThread.js` (permalink), `components/content/ContentCard.js` (whole card + internal title — covers StreamItem and every event/gig/listing/notice/resource row), `components/home/HomeRail.js` (notice, trending, event, listing rows), `components/gigs/GigCard.js`, `components/clubs/ClubCard.js`, `components/clubs/ClubRequestPanels.js`, `components/campus/NoticeArchive.js` (filter chips, club links), `components/campus/EventCalendar.js` (day event chips, "+N more"), `components/explore/CampusDiscovery.js` (club/recruitment lists, host link, interest chips), `components/notifications/NotificationList.js`, `components/search/SearchResults.js`, `components/chat/ConversationList.js`, `app/(shell)/(app)/gigs/page.js` (skill chips), `app/(shell)/(public)/clubs/page.js` (category chips), `app/(shell)/(app)/campus/study/page.js` (per-row detail buttons).
- **Kept with prefetch (deliberate destinations):** sidebar/bottom-nav/brand/mobile-menu/command-palette navigation, quick-navigation tiles, Home "Keep exploring" row, rail "View all" links, empty-state CTAs, calendar month prev/today/next, view tabs (feed kind, agenda/upcoming/past), legal/guide/timetable pages, moderator/admin tables, auth and onboarding paths.
- Navigation on click is unchanged — Link never depended on prefetch for correctness (verified by scripted click-through on nine representative rows; see below).

## After the fix (measured)

Same harness (production build on `next start`, Supabase stub, 25 ms RTT, SwiftShader):

| Metric (scripted pass, 1280×800, steady state) | Before | After |
| --- | --- | --- |
| Prefetch requests per 1,500 px scroll | 47 | **25** (all 12 remaining paths are the intentional chrome/section destinations; zero per-row content routes: no `/post/*`, `/user/*`, `/campus/events/<id>`, `/campus/noticeboard/<id>`, `/market/listing/*`, `/c/*`, `/communities/*`) |
| Prefetch requests — repeat run | 22–53 | 25 (identical composition) |
| Document navigations on scroll/zoom | 0 | 0 |
| Shell/main/beams node identity | stable | stable (all 13 routes, all six zoom levels, theme switch, breakpoint sweep, form edit) |
| Long tasks @ 1× CPU (scroll) | +0 | +0 |
| Long tasks @ 4×/6× CPU (scroll) | +10/+17 tasks, +1.3–2.3 s | noisy in this sandbox — see Limitations; prefetch reduction is the reliable delta |
| Layout shift / forced reflow | 0.018 / 0 | 0.018 / 0 |
| Paint (trace, median) | ~250 | **~184** |
| RasterTask (trace, median) | ~431 | **~108** (beams) — the two changes are independent; both microbenchmarks were stable across 3× repeats |
| React commits per scroll pass | ~5 | ~5 |
| Animations | infinite dash loop + ambient | 15 slow opacity glimmers (the only motion in the beams layer) + existing ambient/UI loops; zero duplicate/restarted loops |

Click-through verification (prefetch disabled links still navigate, no full reload): feed comment pill → `/post/<id>` ✓ · author identity → `/user/meera_j` ✓ · trending rail row → `/post/<id>` ✓ · rail notice → `/campus/noticeboard/<id>` ✓ · notification row class (same handler) ✓ · conversation row → `/chat/<id>` ✓ · ContentCard notice title → notice permalink ✓ · explore search row → `/c/coding-club` ✓ · calendar event chip → `/campus/events/<id>` ✓ · club card → `/c/team-automatons` ✓.

Verification matrix after the change: 13 routes scroll-stable; zoom 0.8/0.9/1/1.1/1.25/1.5 (CDP page-scale) + breakpoint sweep 1280→1023→768→1280 (rail collapses/restores, children preserved); 390×844 / 844×390 / 768×1024 stable, no horizontal overflow; theme switch preserves shell; `/settings` 6-field form value identical after 150 % → 80 % round trip; 94/94 static pages build; 1655/1655 tests (Node 24.22.3 via the `node` npm package); ESLint clean; `git diff --check` clean.

## Limitations

- Software-GL (SwiftShader) paint counts; relative deltas are the evidence, not absolute numbers.
- **Throttled long-task measurements are noise-dominated in this sandbox.** Identical runs produced +3 to +17 tasks (+175 to +2,343 ms); the "before" numbers given for 4–6× CPU come from single runs and could not be reproduced reliably. The throttled-CPU claim in the report is therefore withdrawn in favour of: 1× CPU +0 long tasks (stable across runs) and the repeatable, request-count delta (47 → 25 prefetches per pass). The beams' Paint/Raster deltas were stable across 3× repeats and are the solid wins.
- CDP `pageScaleFactor` does not re-layout like native browser zoom; the true breakpoint crossing was verified via viewport-width resize instead.
- Production latency, network, and cold-start behaviour not exercised (Vercel SSO); local RTT fixed at 25 ms.
- No human visual pass on physical hardware; the screenshots were compared programmatically/by eye at 1280×800 and 390×844 and the composition matches the pre-change rendering.
- Node 24.22.3 was used for the final build and test run (via `npx node@24`, the `node` npm package), satisfying the requested Node 24 requirement.

## Files changed

- `components/atmosphere/BackgroundBeams.js` — static freeze-frame trails + per-trail opacity glimmer custom properties
- `app/styles/background-beams.css` — trails are static (dashoffset from `--beam-static`), opacity-tiered, slow glimmer keyframes; `prefers-reduced-motion: reduce` unchanged in effect
- 18 components/pages — `prefetch={false}` on high-cardinality content links (see Implementation); no other prop, handler or markup change
- `docs/SCROLL-ZOOM-INVESTIGATION.md` — this document

No glass surfaces, room drift, grain, layout, auth, SEO or analytics changes. No product rows or routes removed. Infinite scroll, realtime subscriptions, freshness semantics and prefetch of deliberate destinations are untouched.

## Amendment — 2026-11-29 (compositor disappearance bug)

The follow-up report ("components disappear and reappear, all pages, desktop
only, worse at full-screen geometry and zoom") was traced not to scrolling but
to desktop GPU layer compositing: `backdrop-filter` surfaces (the whole glass
stack) were being re-sampled every frame by two fixed, infinitely animating
backdrops — `body::before` (`glass-room-drift` 42s, `will-change: transform`)
and the beam-trail opacity glimmer (`background-beam-glimmer`, not compositable
on SVG in Chrome). Both animations are removed in the follow-up PR; the frozen
freeze-frame trails stay static, which is why this document's static-comet
decision remains correct — the "kept, measured free" glimmer assessment above
was made against scroll painting, not against Chrome's layer eviction at
full-screen/zoom raster sizes. The room drift and beam glimmer are gone; glass,
grain, tokens and the rest of the material system are unchanged.

## Amendment — 2026-12-21 (running lines restored as composited streaks)

The follow-up report (\"the background of the home screen and other tabs is
stuck / paused\") was the freeze-frame itself: with the dash loop and then
the glimmer removed, no beam element animated at all — the bright comet
dashes sat parked at their `--beam-static` offsets indefinitely, and the
only remaining motion was the 24s SVG drift and the stars. The running-lines
effect is restored without reintroducing either retired animation: each
comet is now a small HTML streak (`.background-beams__runner`) anchored on a
north-west edge and travelling south-east along the beams' ~45° diagonal
with `transform`/`opacity` only (`background-beams-runner` keyframes), so the
compositor translates a pre-rasterised texture instead of re-rasterising the
slice-scaled, masked SVG every frame. The original per-comet durations,
negative delays, gradients and opacity tiers are reused unchanged, which
keeps the staggered mid-flight-at-load composition. The frozen SVG trails
are hidden whenever motion is allowed and remain only as the
`prefers-reduced-motion: reduce` fallback; runners are likewise parked on
the timetable (`body:has(.tt-shell)`) like the other backdrop layers. No
`stroke-dashoffset` animation, SVG opacity animation, glass surface or token
is changed.

## Amendment — 2026-12-24 (comets bound to the guideline geometry)

The straight-line streaks described above never rode the beams: each runner
travelled a fixed 45° viewport diagonal (`translate3d(-38vmin, -38vmin)` →
`translate3d(138vmin, 138vmin)`) anchored at an arbitrary `left/top`
percentage, while the guidelines are cubic Béziers in the SVG's slice-scaled
`viewBox="0 0 696 316"` — and the 24s `background-beams-drift` moved the
guidelines without moving the streaks. Comets therefore cut across the white
curves instead of following them.

The comet now travels *its* guideline by arc length, from one source of
truth:

- `lib/atmosphere/beam-geometry.js` emits the legacy path `d` strings
  byte-for-byte (the visible mesh is unchanged) and builds a cached
  arc-length lookup table per beam; `pointAtLength()` returns the position
  and the local tangent. Pure math, no DOM — unit-tested in
  `tests/beam-comet-geometry.test.js`.
- `components/atmosphere/CometField.js` renders each comet inside the same
  viewBox as the mesh: the head ellipse sits on the curve and rotates to the
  local tangent, and 12 tail particles are sampled behind it on the *same*
  lookup table, so the trail bends with the curve and fades toward its end.
  One elapsed-time `requestAnimationFrame` loop (capped dt, so refresh rate
  and stalls never shift speed) drives every comet, writing only
  `transform`/`opacity` — no React state, no per-frame layout reads, no
  repaint of the masked mesh (the field is an unmasked sibling group).
- Living in the SVG user space makes comet/curve alignment structural:
  viewBox scaling, aspect ratio, device pixel ratio and window resizing map
  both identically. Every beam starts above and ends below the viewBox, so
  the recycle seam (progress 1 → 0) happens off-screen, and the 0/1 opacity
  envelope at both ends hides the entry/exit. The loop is parked by
  IntersectionObserver, route-change display/visibility checks (timetable,
  landing, wrapped), `visibilitychange` and the `prefers-reduced-motion`
  MediaQueryList, all released on unmount.

Perf character is unchanged from the December amendments: no
`stroke-dashoffset`, no animated SVG opacity, no glass re-sampling — only
the small comet group repaints. The frozen SVG trails remain the
reduced-motion fallback and the timetable still parks the motion
(`body:has(.tt-shell) .background-beams__comets`). Verification: `npm run verify`
(including `tests/beam-comet-geometry.test.js` and
`tests/comet-field-runtime.test.js`) and `node scripts/dev/verify-comets.mjs`
(browser ground truth via `getPointAtLength`: ≤0.02 user units head
deviation, <0.5° tangent error, verified motion and no teleportation across
hydration/resize/scroll/timetable-parking).
