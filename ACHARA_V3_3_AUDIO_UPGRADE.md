# ĀCHĀRA V3.3 — Voice previews and non-overlapping sound effects

Based on V3.2 source. Target system: Kali Linux, Intel Celeron, 4 GB RAM.

## Changes
- **Settings > Audio & Voice:** existing male/female voice preference is retained; explicit Preview selected voice button plays a greeting in the currently selected language, reporting an error when no matching voice is available.
- **Settings > Sound Effects:** existing opt-out remains. Added a gentle notes-ready chime and task-completion tone; existing mic and focus tones remain.
- **Strict speech priority:** the sound-effects engine does not start new effects while TTS is active and immediately stops ongoing UI tones when speech starts. At study generation completion, any earlier status announcement is stopped, the notes-ready chime plays, then the spoken completion announcement follows after the chime rather than overlapping.
- All effects are synthesized with the browser WebAudio oscillator. There are no new music or audio file downloads, and no audio uploads.

## Voice coverage honesty
- The codebase has separate ElevenLabs voice IDs for preferred male and female voices, currently used for English and Hindi. You still need to configure the `elevenlabs-tts` Edge Function and its secret for cloud playback.
- Other languages currently use installed browser voices. Gender-matching availability depends on installed browser/OS voices; the app will show an error rather than silently switching to a voice known to be opposite to the preference. These changes **do not guarantee** male and female output in all eight shortlisted languages.
- The user-approved eight-language shortlist remains **a future implementation plan**; this patch does not change the existing language menu or language-generation backend.

## Install
1. Back up your working V3.2 folder.
2. Extract this ZIP into a separate folder (`achara-v2`).
3. Copy your existing working V3.2 `.env` into the extracted project root (do not send it to others).
4. `npm install --no-audit --no-fund`
5. `npm run dev -- --port 8080 --strictPort` (stop earlier Vite servers using that port first).
6. No new database migrations or Edge Function redeployments are needed for these particular frontend settings and effects. Your existing backend deployment remains in use.

## Validation status
Modified TS/TSX files passed TypeScript isolated syntactic transpilation. Full production build and provider integration have not been verified. Run a full `npm run build` locally after installing dependencies.
