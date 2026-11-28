# ĀCHĀRA V3.4 — Integration handover (developer preview)

This is an updated **source project**, not a validated production deployment. Preserve your working V3.3 installation and existing secrets. Do not deploy unreviewed migrations to a live database without backup.

## Kali Linux / 4 GB RAM

```bash
cd ~/Downloads
mkdir -p ACHARA_V3_4
unzip ACHARA_V3_4_Hackathon_Integration.zip -d ACHARA_V3_4
cd ACHARA_V3_4/achara-v2
cp ~/Downloads/ACHARA_V3_3/achara-v2/.env .env  # adjust older .env path if needed
npm install --no-audit --no-fund
npm run dev -- --port 8080 --strictPort
```

Keep old Vite servers stopped so port 8080 is available. Current Node 22.22+ or newer Node LTS recommended.

## Cloud configuration

Frontend `.env`: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`; for Web Push add `VITE_VAPID_PUBLIC_KEY` (public, safe for frontend).

Supabase Edge Secrets: existing `GEMINI_API_KEY`, `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`; new `GOOGLE_TTS_API_KEY` (a **Google Cloud Text-to-Speech** API key on a project with the service enabled, not simply a Gemini AI Studio key); `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `REMINDER_CRON_SECRET`. Never put API secrets in frontend `.env`.

The cloud TTS function queries Google Cloud's voice catalog per language and requested gender before synthesizing. Hinglish uses Hindi locale and must be quality-tested; gender and language coverage vary, and deep male tone is a design preference rather than guaranteed for all languages. The previous ElevenLabs speech path is no longer called by main speech functions. If new TTS is not configured, speech reports unavailable; **text features remain usable**.

## Supabase migrations / functions

Back up the database and review new migrations first:
`20261125000100_achara_v34_push.sql`, `20261125000200_meeting_schedule.sql`, `20261125000300_onboarding_completion.sql`, and `20261125000400_recurring_task_completions.sql` in `supabase/migrations/`.

Apply through your normal migration review process (e.g., `npx supabase db push` **only after reviewing all prior unapplied migrations**).

```bash
npx supabase link --project-ref ogzuqerqardvnxpkflhv
npx supabase functions deploy copilot-chat --no-verify-jwt
npx supabase functions deploy generate-study-content --no-verify-jwt
npx supabase functions deploy summarize-notes --no-verify-jwt
npx supabase functions deploy solve-question --no-verify-jwt
npx supabase functions deploy achara-tts --no-verify-jwt
npx supabase functions deploy meeting-host-action --no-verify-jwt
npx supabase functions deploy dispatch-task-reminders --no-verify-jwt
```

All three new functions enforce authentication/secret checks themselves; do not remove those checks. `dispatch-task-reminders` is intended for a **trusted once-per-minute scheduler** using POST header `x-cron-secret` whose value matches `REMINDER_CRON_SECRET`. Deploying it without scheduling does not send background reminders. Web Push depends on browser permission, VAPID configuration, a subscription saved in `push_subscriptions`, and the device/browser permitting delivery.

## Smoke tests

1. Sign up via a fresh account → Profile; verify mobile SMS OTP via configured Supabase SMS provider, then save details. Sign out/in and ensure previously completed onboarding is skipped.
2. Choose each of nine languages → notes and Copilot text; Telugu glyphs must render. Voice preview male/female must be checked separately per language; unsupported combinations should show a clear error rather than switching voices.
3. Copilot `Add football at 6 PM` saves title `Football`, time `18:00` and today's date. `Add revision every Monday and Friday at 7 PM` stores one recurring task with `recurrence_days` set to Monday and Friday; per-day completion lives in `task_completions`. `Start a custom 45 minute timer` creates a fresh 45-minute session; confirm replacement when another timer is active.
4. Create a public and private meeting; verify invite code, username, host-only rename/mute/remove/end using two accounts.
5. Browser: subscribe to push, call the trusted scheduler, and verify task 5-minute and start-time reminders. Future meetings can have a start time and reminders for current members/host.
6. Android native build: enable overlay permission; focus timer overlay works with pause/resume. Outside-app Copilot is **not enabled** because it requires further native privacy and lifecycle work.
7. Study diagrams: Mermaid/SVG selectable-text render should supplement raster AI images. Complex diagram label positions and factual correctness still require human review.

## Limitations — do not describe as completed

- Full production compile, native Android build, and live Google TTS/Push/LiveKit two-user tests were not possible in this environment.
- Persisted Copilot history remains local browser storage, not synced across devices.
- Outside-app floating Copilot remains disabled; Android's timer overlay already existed and is now wired to Settings.
- Meeting co-host assignment, participant screen-share restrictions, and full voice transcription/analysis are not implemented in this patch.
- Per-date recurring task completions use a new `task_completions` table and require the new migration. Verify existing task recurrence semantics and RLS before production.
- Browser push notifications are best effort, may be delayed by OS restrictions, and need a configured scheduler. Some cloud or older browsers may not support them.
- New Google Cloud voices can incur billing. Do not place cloud keys in the client; confirm language coverage by testing.
- This is a partial V3.4 implementation, not an assertion that every requested feature is production-ready.

## Features requiring additional engineering or testing

- Outside-app **Copilot overlay** is not implemented (the setting is visibly disabled). Android's existing native timer overlay is wired into Settings, but needs a native Android device build and permission test. Browser/PWA cannot draw above unrelated applications.
- Host controls have a new server-authorized function for renaming, muting, removing and ending meetings; co-host roles, participant share restrictions and meeting transcription are not implemented. Test with two authenticated users.
- Offline/closed-app push requires an external trusted scheduler, live subscriptions and server VAPID keys; push delivery is platform-dependent, and `npm:web-push` compatibility with Supabase Edge Deno runtime is not yet validated. No reminder is guaranteed until live-tested.
- Accurate labels in AI raster images are not guaranteed. The study generator requests Mermaid/SVG text diagrams when appropriate, which is a supplemental strategy, not complete diagram accuracy.
- The new cloud TTS path replaces previous speech routing but requires a Google Cloud TTS API project, key, enabled billing where required and verification of female/male voice quality per language. Hinglish mixed-language pronunciation needs special checking. Do not store API keys client-side.
- Database migrations, production build, phone OTP delivery, Android build and live services have not been fully integration-tested.
- Copilot stored chat history currently remains browser-local; not synchronized across devices.

## Troubleshooting

- If `npm install` is slow, close other apps on 4 GB RAM and run `npm install --no-audit --no-fund`; retain existing Node v24.
- If Vite says 8080 is in use, stop the previous Vite process first (do not kill arbitrary processes).
- For Copilot AI: check function logs, ensure `GEMINI_MODEL=gemini-3.5-flash-lite` or a verified supported model, and verify `GEMINI_API_KEY` in Edge Secrets.
- For OTP: configure a real Supabase SMS provider; no fake frontend OTP acceptance is offered.
- For overlay: use the native Android build with permissions; Kali desktop/browser cannot test native Android system overlays.
