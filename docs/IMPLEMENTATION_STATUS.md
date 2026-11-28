# Āchāra upgrade implementation status

This package contains a source-level integration pass, not a production release.

## Implemented in this source package
- Google-only sign-in page using the existing Lovable OAuth bridge and Supabase session flow.
- Student profile page with student details, Your Way preference storage, and avatar upload client (requires a `profile-avatars` Storage bucket and policies).
- New Supabase migration for student profiles, per-user tasks, private study history, daily targets, push subscription records, and meeting room metadata.
- Routine date picker and task date selection; basic recurrence labels are stored in the existing `repeat` field.
- Focus analyser now displays and saves a separate daily target alongside the existing weekly target.
- Summarizer file drop area.
- A LiveKit token Edge Function skeleton with authenticated-user verification.
- Environment secret handling documentation and `.env.example`.

## Not yet production-complete
- Mobile OTP: SMS provider, verification Edge Function, rate limiting, and verification UI remain to be configured.
- True recurring task expansion, per-occurrence completion, calendar month/week grid, and reliable background push delivery need implementation.
- Web Push requires VAPID keys, service-worker push handlers, and a scheduled delivery worker; storing subscriptions alone does not deliver reminders.
- AI study analyser still needs a server-side weekly report pipeline, routine-aware recommendations, and an approval workflow. Current Focus screen has deterministic progress insights and editable targets.
- Notes output controls (short/detailed, labelled/unlabelled, diagram styles) need end-to-end prompt and UI wiring.
- Summarizer large-file chunking and higher server payload limits are not implemented. Current 20 MB limit remains intentionally unchanged because base64 uploads can exceed Edge Function request limits.
- LiveKit token issuance is present, but the browser meeting client is not migrated. Existing Jitsi room UI is retained to avoid breaking meetings before the LiveKit client and room authorization are integrated.
- Public/private meeting authorization, webinar speaker/audience controls, Q&A moderation, and 1,000-attendee load tests remain outstanding.
- Google Calendar integration is intentionally deferred.
- Existing review-list RPC must be audited in the target Supabase project. The migration locks table access down to owner/admin JWT roles.
- Load testing, observability, rate limiting, backup restore drills, and production security review are required before large-scale launch.

## Required deployment steps
1. Restore dependencies with `npm ci` in an environment with npm registry access.
2. Set only `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and project ID in local `.env` based on `.env.example`.
3. Apply migrations to a staging Supabase project after taking a backup and reviewing legacy task/history data implications.
4. Configure Google OAuth redirect URLs in Supabase and Google Cloud.
5. Create the `profile-avatars` storage bucket and owner-only storage policies.
6. Set LiveKit credentials as Supabase Edge Function secrets; never add them to frontend `.env`.
7. Deploy `livekit-token` and verify with an authenticated staging account.
8. Run TypeScript, lint, production build, and feature regression tests.

Do not deploy this package to production or announce 1,000-attendee/crore-user capacity until the outstanding items above are completed and tested.
