# V2.1 meeting diagnosis + curated music + study response improvements

- Removed the student-upload-music interface, IndexedDB audio importing, and local-file music implementation. Focus Music retains curated tracks and ambient/binaural tools. The eight existing hosted `.asset.json` URLs still require valid audio hosting; this package does not contain the actual MP3 bytes.
- Meeting page now shows HTTP errors from `livekit-token` clearly, distinguishing network/function deployment problems. A failed function request is not proof of a LiveKit video problem; no backend settings can be fixed merely by editing frontend code.
- Educational image prompts now discourage illegible generated text and maintain precise label lists in separate written content. This is a partial improvement, NOT a solution for correctly overlaid text; a proper structured SVG/HTML diagram renderer remains recommended.
- To enable meetings, deploy `supabase/functions/livekit-token` to the SAME Supabase project configured in your `.env`, and set the server-side `LIVEKIT_URL`, `LIVEKIT_API_KEY`, and `LIVEKIT_API_SECRET`. Do not put LiveKit secrets in `VITE_` variables.
- **Security**: meeting membership check stays enforced server-side. Never disable JWT verification or room membership checks just to bypass connection errors.

# ĀCHĀRA — Voice-First Study Companion / Hackathon V2 working source

This folder is a **modified copy of the user's uploaded Achara_Gemini_Handover.zip**, not a rebuilt mockup. It preserves the existing React/Vite frontend, Supabase functions/migrations, LiveKit integration and Android source. A full build and real-service integration test were **not** possible in this isolated environment; **do not treat this ZIP as a tested production release**.

## Implemented in this source revision

1. **Homepage profile shortcut**: top-right language selector replaced by an accessible profile link (`/profile`). Other language-related code is unchanged.
2. **Real SMS OTP UI**: Supabase Auth `updateUser({phone})` requests a phone-change code, `verifyOtp({type:'phone_change'})` verifies it. Only verified phone numbers are saved into the student profile. Requires Supabase Phone Authentication and configured SMS provider, which are not supplied here.
3. **Meeting chat**: ephemeral LiveKit data-channel group chat. Messages appear only for currently connected participants and do not persist. Requires a deployed LiveKit token function and working LiveKit instance.
4. **AI meeting recap**: a new `analyze-meeting` Supabase Edge Function summarizes **only the current locally visible meeting chat** on explicit click. It does **not** transcribe audio/video, record calls, create a full meeting transcript or store results. It requires `GEMINI_API_KEY` and deployment.
5. **Public/private meeting choice**: meeting creation now writes the existing `study_rooms.visibility` column. The directory shows all public rooms returned by `list_live_rooms`, even if the live participant count is zero. Private access continues through the existing `join_study_room` invite-code RPC. This depends on the privacy-hardening migrations from the original archive being deployed.
6. **Six-digit new room codes**: newly created room codes are numeric using browser `crypto.getRandomValues`; old alphanumeric invite codes remain usable.
7. **Username and meeting display name**: profile username/full name is retrieved; a meeting-only name can be edited. The profile's unique username relies on the existing database uniqueness constraint.
8. **Routine '+' interface**: replaced browser `prompt()` popups with a compact dialog: task, time, today/daily/weekdays/selected weekdays. Selected weekdays generate individual occurrences for the *next four weeks* rather than an infinite recurring rule. Voice task input is preserved.
9. **Music import**: in Focus Music, **Add your music files** imports MP3/WAV/M4A/OGG audio directly into browser IndexedDB. No manual file copying or code editing. User-imported tracks are local to that browser/device and can be removed. Storage quotas vary; **existing eight `.mp3.asset.json` entries refer to external Lovable-hosted audio and contain no embedded audio data**.
10. **Adaptive study-note length**: backend recognizes terms such as `short`, `brief`, `simple`, `detailed`, `full explanation` in a spoken/typed topic; defaults to moderately sized output rather than asking for excessively long notes.

## Not yet complete (honest hackathon checklist)

- Image generation still uses Cloudflare FLUX Schnell, which often struggles to spell labels and fit complicated scientific illustrations. Its output is NOT guaranteed textbook-accurate, complete, or printable. A robust future fix requires a structured diagram specification and SVG-rendered text/labels over scientifically checked diagrams rather than hoping raster generation produces correct lettering.
- Background push notifications **while the app is closed** are not implemented. A service worker, opt-in push subscriptions, secure server-side scheduling and an appropriate push service are needed. Browser notifications require permission and platform support.
- Meeting host moderation (mute/remove/lock/co-host), advanced waiting room, recording/consent, and analysis of spoken meeting audio are not implemented. These require verified host authorization and additional LiveKit server APIs; they should not be added as insecure browser-only buttons.
- User-supplied music is NOT bundled in this ZIP. Import it through the app. The old Lovable audio links may not be reachable on another deployment.
- Live backend services (OTP/SMS, Gemini, Cloudflare, LiveKit, Supabase) were NOT configured or tested; no credentials are included.
- This source includes migrations from the original project which MUST be reviewed against the remote database before application. The repo's own `DATABASE_REPAIR_NOTES.md` says not to push blindly.

## Kali Linux / Intel Celeron / 4 GB RAM

Use an up-to-date Node LTS version supported by your dependencies (some package versions require a more recent 22.x than 22.16), with npm and a single lightweight editor/browser session. In the project folder:

```bash
cp .env.example .env
# fill in PUBLIC Vite values from your own Supabase project (never insert secret API keys)
npm install --no-audit --no-fund
npm run build
npm run dev
```

This archive contains the original `bun.lock`, not a guaranteed npm `package-lock.json`, so use `npm install` to create the npm lockfile, or use Bun with the original lockfile. Run the browser at `http://localhost:8080`.

For backend: deploy only the functions/migrations after confirming the correct Supabase project and taking a database backup. Specifically deploy `analyze-meeting`, and configure Supabase Phone Auth with an SMS provider. Set `GEMINI_API_KEY`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` in trusted server-side configuration only. Keep the original service settings that are actually used by your project.

**Security:** Do not publish secrets, uploaded source backups, database dumps, `.env` values, or real student contact information. This delivery intentionally omits the original ZIP's `backups/`, `.netlify/`, `supabase/.temp/`, nested deploy archives and local caches. Project URLs in configuration are not secrets, but verify the project reference before using it.

## Test checklist before showing judges

- Sign up and profile: unique username, phone code sent/verified, profile data saved.
- Study: voice→topic, short/detailed notes, correct markdown/LaTeX, image input, and generated outputs.
- Music: import actual MP3, play, change pages, return to player, remove track, reload browser.
- Routine: add one-time/daily/selected-day task; speech-to-task; check recurrence (4-week limitation).
- Two accounts/two browsers: create public room, see directory even empty, join public room, message each other and run chat recap; create private room, confirm it is absent from directory and join via code.
- Verify host vs attendee privileges. Existing LiveKit backend must deny unauthorized joins.
- Confirm no uploaded music is unexpectedly sent to a remote server.
- Check memory/CPU load and browser mic/camera permissions on the actual 4 GB Kali Linux machine.

## Verification actually performed during preparation

- Inspected original source tree and selected files for functional gaps.
- Syntax parsed changed `.ts`/`.tsx` files using TypeScript parser: no syntax diagnostics.
- Could not finish dependency installation or run a real Vite production build in this environment, so type integration and runtime behavior remain unverified.
