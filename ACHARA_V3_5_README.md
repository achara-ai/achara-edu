# ĀCHĀRA V3.5 — integration development build

Base: V3.4.3 Speech & Diagram Patch. Existing colour palette, bottom navigation, email login and no forced profile/OTP onboarding are retained. No paid service or billing change is needed to install the source. **Do not deploy directly to production without testing.**

## Installation (Kali Linux)

Extract the release beside V3.4.3, copy the previous `.env` (public Supabase URL/publishable key only), install dependencies, and run Vite on port 8080. Stop the old Vite server with Ctrl+C first.

```bash
cd ~/Downloads && mkdir -p ACHARA_V3_5 && \
unzip -o ACHARA_V3_5_Integration.zip -d ACHARA_V3_5 && \
cd ACHARA_V3_5/achara-v2 && \
cp ~/Downloads/ACHARA_V3_4_3/achara-v2/.env .env && \
npm install --no-audit --no-fund && npm run dev -- --port 8080 --strictPort
```

Use your actual V3.4.3 path if different. Never put ElevenLabs/Gemini credentials in a VITE_ variable or in Git. This release contains no actual `.env` file.

## Backend

Back up your Supabase database; ensure the previous V3.4 migrations have been applied. Review `supabase/migrations/20261126000100_achara_v35_meeting_delete.sql` (host-only deletion policy) and apply it in Supabase SQL Editor if not already applied. Do not blindly rerun all migrations against your production database. The previous reminder, task recurrence and profile storage prerequisites remain necessary.

From the new project directory, with your existing authenticated Supabase CLI:

```bash
npx supabase link --project-ref ogzuqerqardvnxpkflhv
npx supabase functions deploy achara-tts --no-verify-jwt
npx supabase functions deploy achara-stt --no-verify-jwt
npx supabase functions deploy copilot-chat --no-verify-jwt
npx supabase functions deploy summarize-notes --no-verify-jwt
npx supabase functions deploy generate-study-content --no-verify-jwt
npx supabase functions deploy meeting-host-action --no-verify-jwt
```

These functions perform their own authentication checks. Keep them intact. Existing GEMINI_API_KEY and ELEVENLABS_API_KEY stay in Supabase secrets. Optional secrets: ELEVENLABS_TTS_MODEL (default eleven_v3), ELEVENLABS_STT_MODEL (default scribe_v2), ELEVENLABS_MALE_VOICE_ID and ELEVENLABS_FEMALE_VOICE_ID (override built-in candidate IDs). Check your API key permissions/credits and your provider's actual available voices. Speech rate is now applied by the browser audio element rather than sent to the synthesis model. V3.5 deliberately uses immediate visual feedback + a local generation cue, not an instant spoken announcement: cloud synthesis takes time. Voice recordings are sent to ElevenLabs on recording completion; only use it with permission. TTS/STT live accuracy is unverified.

The summarizer now calls Gemini using text and inline PDF/image data instead of the old Lovable gateway. Test one small PDF or image first. XLSX/PPTX text extraction remains client-side; old binary PPT format and large files may fail. No guaranteed OCR fidelity or page-cited retrieval. Diagram, mind-map and flowchart rendering defaults to Mermaid/text labels; optional `ENABLE_AI_ILLUSTRATIONS=true` uses Cloudflare for diagrams only, with old limitations. No verified anatomical illustration engine is included.

## Curated music

Add your own appropriately licensed MP3s to `public/music/` with these exact filenames: limitless-focus.mp3, intense-study.mp3, limitless-waves.mp3, quantum-focus.mp3, pure-focus.mp3, deep-focus.mp3, exam-focus.mp3, brainwave-focus.mp3. No music files are bundled. A missing file is still displayed as unavailable. Large tracks are best hosted separately for launch. No student music uploads. The current calming sounds are synthesized approximations, not recorded real forests/rain/etc. The larger card and audio-priority changes retain the existing controls.

## What this build actually includes

- Speech mode settings (automatic, on request, disabled); microphone requests are treated as requests for voice feedback in on-request mode; manual message Listen and note playback controls; rate at playback; provider errors surfaced more clearly; one microphone recording lock; automatic transcription language detection.
- Persistent Copilot across routes; home microphone sends transcript to the same Copilot action handler and shows reply on home; teacher-oriented prompt; custom timer handling; routine parser improvement. Some deterministic action confirmations remain English and multilingual natural-language actions still need work.
- Eight reactive robot expression images from the approved design, displayed in the same circular control, with app-state animations for listening, processing, playback, teaching, success/error and inactivity. State-driven, not a looping GIF. Wave bars animate during playback; no actual lip-sync or gesture rig yet.
- Study hub: existing generator retained at /study/generate; personal local course library with notes/text-file import, starter online-safety course, self-marked completion record; two Sanskrit Gita starter verses with AI regional-language explanation; virtual ideal DC resistor circuit (series/parallel, switch, adjustable values) and ideal projectile-motion demo. These are starter modules, not a full accredited LMS or general-purpose simulation builder.
- Home streak and signed private profile avatar, compact desktop quick actions. Existing profile page retained. Telugu gets a Roman-script fallback name and existing online Noto font fallback; native glyph availability still needs device testing.
- Meeting whiteboard live strokes, hand raise, emoji reactions, fullscreen, creator-only deletion via server and RLS; Google Calendar add-event link for scheduled rooms (one-hour default). Calendar link uses public deployment URL when developing on localhost. Users review and save events themselves. Live whiteboard is ephemeral, late joiners don't receive prior strokes; no shared undo/redo/export or persistence. No OAuth two-way sync, co-hosts or full transcription in this release.
- Local music references, larger existing calming sounds panel, speech/mic priority for playlist and synthesized audio, more local tones and SFX volume. Automatic restart and audio coordination need real-device tests. Not every newly defined sound has an event hook. No sound mixer, favourites, shuffle/seek upgrade or full focus-music automation yet.

## Verification / pending work

133 TS/TSX source files parsed with zero syntax errors; seven deterministic routine assertions passed. ZIP integrity checked. `npm ci --offline` failed due to an uncached zod dependency. Full TypeScript type check, Vite build, browser UI, Gemini, ElevenLabs, Supabase, LiveKit and Android integration have NOT been verified. No deployment made here.

Remaining requested work: complete STT/TTS integration tests and all nine-language/gender pronunciations; actual amplitude-driven lip-sync, improved animation transitions; native overlay Copilot, Android timer/push device tests; full knowledge map, adaptive practice, spaced revision, briefing, exam planner, doubt notebook, source-grounded document Q&A, offline study library and privacy dashboard; comprehensive courses/certification and licensed complete Gita source; general simulation builder and more science simulations; calendar OAuth, event updates/invites/reminder sync; persistent collaborative whiteboard and advanced moderation; soundscape mixing and enhanced music player. SMS verification remains intentionally postponed until launch. These are not represented as completed features.

## Test order

1. Run `npm run build` and `node tests/routine-commands.cjs` locally. Keep V3.4.3 backup. Report compile errors before migrating.
2. Sign in as an existing user. Verify no forced profile. Verify home avatar after saving a photo, streak and new Study routes.
3. Deploy six functions, apply host-only RLS migration after review. In Settings test English preview male/female at 1.0x then 0.8x; test Kannada/Telugu; check credit balance. Use Edge Function logs for status errors. Do not share keys.
4. Home mic: speak a short command, tap again, inspect transcription/reply. Test Copilot mic similarly. Text command `Add football at 6 pm` should save a separate time and today-only date. Try daily recurrence; confirm database records. Verify fresh custom timer does not resume old session.
5. Generate notes and a diagram, then upload a small PDF. Confirm Listen, Pause, Resume and Stop; test speech modes and immediate local feedback. No random greeting diagram.
6. Add one approved MP3, refresh, play; test sound priority with mic/voice. Test meetings using two test accounts, only creator deletion, live board, reactions, hand raise, fullscreen and Google Calendar draft. Confirm existing notification setup separately (VAPID/scheduler needed). Test Android only after native build and permission review.
