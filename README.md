# Campus+

Campus+ is a student-run campus platform for posts, communities, events, clubs, listings, messaging and timetables. It uses Next.js, React and Supabase (Postgres, Auth and Row Level Security).

## Local development

1. Install Node.js 24 (`.nvmrc`) and run `npm ci`.
2. Copy `.env.example` to `.env.local`. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for your **development** Supabase project. Configure Google OAuth and its callback URLs in that project as needed. The example documents optional integrations and server-only secrets. Never commit `.env.local` or expose secret keys through `NEXT_PUBLIC_*`.
3. Set up the schema from `supabase/migrations/` on a disposable development project. See `docs/DEPLOYMENT.md` and `supabase/` for setup; do not reset or push migrations to an existing project without reconciling its migration history first.
4. Run `npm run dev` and open the local URL printed by Next.js. A database is needed for authenticated features; development-only preview routes provide sample data without a real account.

## Checks

- `npm run verify` runs lint, service-worker consistency, migration validation against disposable embedded PostgreSQL, the database audit and tests.
- `npm test` runs the Vitest suite; `npm run lint` runs ESLint.
- `npm run build` checks the production build.
- `npm run verify:security` probes a configured **live Supabase project**; review its target and permissions before running it. It is not run automatically in CI.

Use Node 24 for these commands. See `docs/ARCHITECTURE.md`, `docs/SECURITY.md`, and `docs/DEPLOYMENT.md` for architecture, security and deployment details. Never deploy or apply database changes without reviewing the target and authorization.

## Generated evidence and releases

New performance and local design-audit output is ignored; previously committed benchmark JSON and `.hallmark/log.json` remain as historical evidence referenced by `docs/performance/`. Do not treat benchmark fixtures as production data. Release tags should point to reviewed commits on main and be created only as part of an explicitly approved release.
