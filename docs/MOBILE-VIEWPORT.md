# Mobile browser address-bar compatibility (viewport expansion/collapse)

**Date:** 2026-11-28 · **Branch:** `arena/ca5ad93c-setup`
**Scope:** the native Chrome/Safari Android/iOS address bar and its effect on the layout — *not* the in-app search field. Websites cannot (and must not) hide or fake browser chrome; the goal is that Campus+ reacts correctly to the viewport changes the toolbar causes.

**Outcome:** the app is now on stable-viewport units for every full-viewport stage, the only canvas/WebGL surface re-sizes through a coalesced, no-op-skipping ResizeObserver, and the shell, dock and atmosphere do not remount, re-render or re-raster because of toolbar motion. No application-level search bar or fake toolbar was added, and no global component remounts on viewport changes.

## How the platform behaves (and what "correct" means)

The native address bar toggles the *visual viewport* on vertical scroll. Three viewport heights exist:

| Unit | Resolves to | Stable? |
| --- | --- | --- |
| `vh` | the *large* viewport (toolbar collapsed); can exceed the visible area | yes (never changes) but causes scroll-range mismatch |
| `svh` | the *small* viewport (toolbar expanded) | yes — never changes |
| `dvh` | tracks the toolbar | no — re-resolves on every toggle |

`100dvh` on a `min-height` is safe, but on a *centering stage* it re-centers everything on every toolbar toggle (a visible jump). Fixed bottom elements track the visual viewport on iOS/Android Chrome, which is the correct home for the dock.

## Inspection results (what was found, what changed)

| Area | Found | Action |
| --- | --- | --- |
| Full-viewport document stages (`body`, shell roots, login/public/onboarding stages, error page, campus map canvas host, intro preview, route loading) | `min-height: 100dvh` / `min-h-dvh` / one inline `100vh` — re-resolved on toggle, re-centering content | converted to **`svh`** (smallest viewport is invariant to toolbar motion, so nothing re-flows either way) |
| In-flow `vh` max-heights (chat transcript `max-h-[62vh]`, attachments `70vh`, command/feedback sheets `50/90dvh`, sticky rails `calc(100dvh − 6rem)`) | correct as-is; they *want* the current available space and clip rather than re-flow | kept |
| WebGL surface (`createGhostScene.js`, the login ghost) | ResizeObserver fired synchronously during toolbar motion; `setPixelRatio`/`setSize`/bloom resize ran per callback; no rAF coalescing | **rAF-coalesced and no-op-skipped** (box and pixel-ratio compared before touching renderer/composer/bloom); teardown now cancels a pending resize frame and flips a `tornDown` guard |
| `visualViewport` listeners | none exist — deliberately so; nothing in the app manipulates browser chrome | none added |
| Global `resize` listeners | none mutate React state. `components/ui/overlays.js` and `NavigationHelp.js` reposition popups via rAF-coalesced *imperative DOM* writes (no `setState`, no re-render, no reset of scroll) | kept as designed |
| Global React state on viewport change | none. `ShellFrame` reacts only to the `(max-width:1023px)` matchMedia breakpoint — a *width* signal the toolbar never toggles | kept |
| Remounts on viewport change | none: nothing keys components off heights; shell/providers persist across `resize` | verified by node-identity probes (route × zoom × breakpoint sweep) |
| Scroll position | preserved — no programmatic scroll on viewport change; Next.js restores on back/forward; `scroll-behavior: smooth` on `html` is already overridden to `auto` for reduced-motion in `base.css` | kept |
| Fixed / sticky layers | sticky shell header (`top-0`), rail (`position: fixed`, `inset: 12px`), atmosphere (`.night-sky` `contain: strict`, `body::before/after` fixed) | track the visual viewport; no layout escape; no changes needed |
| **Bottom dock** (`BottomNav`) | `position: fixed; bottom: 0; left/right: 0` + `pb-[max(0.75rem,env(safe-area-inset-bottom))]` + `lg:hidden`; z-30 below modals — rides above the Android/iOS toolbar correctly and respects the home indicator where the page declares it | kept; no remount, badge state preserved across toolbar motion |
| Fixed controls / overlays | overlays flip placement with rAF-throttled rereads of `getBoundingClientRect` and clamp to margins | kept |
| Background atmosphere | `body::before` aura (inset −10%), room drift animation, grain overlay: fixed full-screen layers — they must re-raster on any viewport-size change, which is one composited layer | kept; the mobile stages that host them are now `svh`, so *toolbar motion no longer resizes them at all* (only real width/orientation changes do) |
| Tests | `tests/` still asserts inside `100dvh` fixtures only for the offline timetable snapshot (class names not asserted) — unaffected | suite green (1655/1655) |

## What the browsers do, honestly

- **Chrome Android / older Android WebView:** dock pinned above the address bar; toolbar collapses on scroll-down and reappears on scroll-up; layout viewport width is stable → breakpoint-driven UI never flips from toolbar motion.
- **Safari iOS 15+:** identical contract — `svh` frames the small-viewport state; `fixed bottom-0` sits above the toolbar. Without `viewport-fit: cover` (kept deliberately — adding it would push the design under notches), `env(safe-area-inset-bottom)` resolves to 0 and the dock keeps its designed 0.75rem margin.
- **Playwright does not emulate the dynamic toolbar** (it has no address bar), so toolbar-expanded vs toolbar-collapsed states cannot be A/B'd in this sandbox headlessly. The mitigations were verified by construction: the only viewport-derived layout input left in the critical path is `svh`, which is state-independent, and every measured size jump is now rAF-coalesced. A final visual pass on a physical Android/iOS device is listed below.

## On purpose — not changed

- No application-level search bar, no fake browser chrome, no `visualViewport`-based geometry hacks.
- `viewport` export unchanged (`width=device-width`, `initialScale: 1`, `maximumScale: 5`); the timetable route keeps its deliberate `viewport-fit: cover`.
- Glass, grain, layout widths, dock design, `position: fixed/sticky` contracts, auth, and analytics — untouched. (Room drift and beam glimmer were later removed in the compositor-stability fix; see the Amendment in docs/SCROLL-ZOOM-INVESTIGATION.md.)

## Verification

- `npm test` 1655/1655 · production build 94/94 · ESLint clean · `git diff --check` clean (Node 24.22.3).
- 390×844 (portrait) · 844×390 (landscape) · 768×1024 — `/home`, `/explore`, `/settings`: shell/main node identity stable, dock present at the visual bottom, no horizontal overflow, settings field preserved.
- Login route in reduced-motion mode: canvas resizes through the new RO path; opening the route renders the same scene with no console errors.
- **Still open:** real-device Chrome Android + Safari iOS pass (expanded vs collapsed) — this sandbox cannot emulate the toolbar; and iOS `viewport-fit: cover` remains a product decision.
