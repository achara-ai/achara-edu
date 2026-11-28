# Āchāra source audit — 2026-11-07

## Checks performed
- Parsed all 120 non-declaration TypeScript/TSX source files with the installed TypeScript transpiler: no syntax diagnostics.
- Scanned source imports and reviewed the changed authentication, profile, routines, focus analysis, study, reviews, routing, Supabase migration, and LiveKit token files.
- Attempted `npm ci --ignore-scripts --no-audit --no-fund`; it timed out while reaching the package registry.
- Attempted `tsc -p tsconfig.app.json --noEmit`; dependency/type resolution is blocked because `node_modules` is not installed. The resulting missing-module diagnostics are not a valid clean type-check.

## Fixes made during audit
- Added an idempotent `tasks.user_id` column guard to the new migration. The earlier historical migration already adds this column on a normal full migration chain; the guard also makes the new migration safer when deployed to a partially migrated database.
- Removed legacy task and study-history owner policies before recreating the new owner-scoped policies, avoiding duplicate permissive policy definitions.
- Made the new daily-target and push-subscription policy creation re-runnable by dropping the named policy first.
- Fixed routine task state so tasks created through manual and voice flows retain their selected scheduled date.
- Added user/session guards and a cancellation guard around routine loading; session-storage access is now optional if browser storage is blocked.
- Added optimistic-update rollback and an error message when task completion cannot be saved.
- Corrected routine progress to count tasks for the selected date rather than every task in the account.

## Blocking validation issue
`package.json` and `package-lock.json` are out of sync. The lockfile is missing multiple dependencies declared in `package.json` (including Capacitor packages, `jszip`, `react-helmet-async`, `serialize-javascript`, `xlsx`, Drizzle packages, and `postgres`) and records `@lovable.dev/cloud-auth-js` as `^0.0.3` while `package.json` asks for `^1.1.2`. A clean `npm ci` cannot be treated as reproducible until the lockfile is regenerated with registry access and the resolved package versions are reviewed. This audit did not silently remove dependencies or fabricate lockfile entries.

## Not certified by this audit
- A complete TypeScript semantic check, ESLint run, Vite production build, browser test, Supabase migration execution, OAuth/OTP integration test, storage-policy test, meeting-provider test, or load test could not be completed in this environment.
- Existing outstanding feature work is still listed in `IMPLEMENTATION_STATUS.md`.
- Do not deploy this source as production-ready or claim crore-user capacity. Capacity requires a separately designed architecture and measured load testing.
