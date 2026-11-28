# ĀCHĀRA V3 — Copilot + Language & Study Quality (development preview)

Based on V2.2 CORS-fixed project. This archive includes a source-level implementation, **not** a validated production release. Please test it with your real Supabase deployment before the hackathon.

## Added or changed

- Floating Copilot on every authenticated AppLayout page, including meeting pages: movable robot, expandable/minimizable chat, typed or voice input, lightweight CSS animation.
- Copilot text AI through new authenticated `copilot-chat` Supabase function (Gemini). Provides relevant context from the current Study page's **saved generated notes** rather than secretly capturing screen images or other app windows.
- App action handlers: timer start/pause/status, navigation, request to play an available curated track, and opening the Routine task-draft workflow. Task completion, broader screen context and comprehensive app automation remain unfinished.
- Copilot conversation history stored per account in this browser's localStorage, respecting the history preference. This is **not** synced to other devices.
- Settings: adjustable voice playback speed (0.7–1.2x), male/female preference, AI answer length (short/balanced/detailed), chat-history toggle.
- Added selector for India's **22 scheduled languages plus English** and corresponding study-generation language prompts. A visible language option does **not** imply compatible speech synthesis or speech recognition is installed.
- Improved instructions for study generation, note summarization and camera question solving to respect answer length and avoid needless filler.
- Removed ornate automatic rewording of spoken feedback. Existing V2.2 LiveKit CORS fix is retained.

## Important speech limitation

The existing `elevenlabs-tts` function still uses `eleven_multilingual_v2` with two configured voices; the frontend's ElevenLabs path is intentionally used only for English/Hindi. Other languages require suitable system/browser voices, and the selected male/female voice may not be available. It is **not yet true** that one male and one female voice work reliably across all 22 scheduled languages. A tested additional cloud TTS provider and speech-recognition provider are required before advertising that feature. Unsupported voices now fail explicitly rather than silently choosing a known opposite-gender voice. Cloud ElevenLabs requires its secret `ELEVENLABS_API_KEY` in Supabase, not in VITE variables. Voice speed support must also be verified with your account/model.

## Existing limitations not resolved here

- AI-image models still cannot reliably render correctly spelled scientific labels. Diagram rendering using structured SVG/HTML text needs a dedicated implementation.
- LiveKit host/admin features, spoken meeting transcription, meeting recap of spoken audio and broad Zoom-style controls are incomplete.
- Background notifications while the browser is closed are not implemented end-to-end.
- Copilot cannot read arbitrary other websites, private meeting content or screen pixels. It only receives explicit app context; only Study's generated notes are currently attached.
- Copilot does not yet directly save or complete routines; it opens a draft for review.
- App-wide language translation of every UI label has not been implemented: the menu and AI study generation support more locales, but many UI strings remain English.
- No end-to-end deployment, real TTS coverage tests, or full TypeScript production build was possible in this environment.

## Kali Linux / Intel Celeron / 4 GB RAM

1. Extract the ZIP to a new directory, and copy your existing `.env` into the project root. **Do not send API keys, JWTs, LiveKit secrets or OTP tokens into chats.** Only `.env.example` is included.
2. Use a current compatible Node.js release. Some dependencies require Node **>=22.22** (check `node -v`).
3. `npm install --no-audit --no-fund`
4. `npm run dev` → `http://localhost:8080`
5. Log in to your Supabase dashboard and confirm your app is using the intended existing project before deploying.
6. In the project root, use `npx supabase login`, `npx supabase link --project-ref YOUR_PROJECT_REF`. Deploy these modified functions when ready:
   - `npx supabase functions deploy copilot-chat`
   - `npx supabase functions deploy generate-study-content`
   - `npx supabase functions deploy summarize-notes`
   - `npx supabase functions deploy solve-question`
   - `npx supabase functions deploy elevenlabs-tts`
   - Keep your existing `livekit-token` deployment unless you intentionally update it from this archive.
7. Test all functions in your actual Supabase project. `copilot-chat` requires `GEMINI_API_KEY` as an Edge Function secret. Do not set it in frontend `.env`.
8. For Copilot, generate Study notes, open the floating robot, ask a follow-up about those notes; then test timer commands and music availability. Inspect DevTools only if needed; hide authorization headers from screenshots.

## Suggested hackathon smoke tests

- Short/detailed requests change answer depth; normal responses are balanced.
- Language selection changes study-output language. Test each locale with human speakers before declaring TTS support.
- Male/female voice selection and speed are honored where provider voices exist.
- Copilot bubble appears on Study, Focus, and meeting pages; moving it does not activate the chat.
- Chat persistence remains scoped to the signed-in account on that browser; turning persistence off prevents future saves.
- Correct question context is attached only when the current Study page has generated content.
- Focus timer state actually changes, music only reports a requested playback attempt, task draft is reviewed before saving.
- Previously fixed LiveKit localhost CORS continues to work.

