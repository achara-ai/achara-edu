# ĀCHĀRA V3.4.1 — no forced profile / voice status

## What's changed
- Removed the forced `/profile` onboarding redirect for authenticated users. Profile can still be opened and edited normally.
- Removed mobile verification buttons/OTP inputs until launch. Mobile number is optional and labeled unverified unless a previously verified number was already recorded.
- Saving a profile no longer requires a verified number. It no longer navigates away when saved.
- Existing email sign-in continues as before. No new Supabase migration is required for these **frontend-only changes**.

## Voice answer
Voice code **was added in V3.4**: Settings has male/female selection, preview, speed, and voice response toggle. `src/components/voice/VoiceButton.tsx` calls the `achara-tts` Supabase Edge Function with the selected language and gender. The function lives at `supabase/functions/achara-tts/index.ts` and requires a configured `GOOGLE_TTS_API_KEY`, Google Cloud TTS access and deployment to work. **No live voice test has been performed**; neither 9-language correctness nor male/female coverage is guaranteed. Twilio is not required for voice.

## Run
Unzip the archive, copy your previous `.env`, then `npm install --no-audit --no-fund` and `npm run dev -- --port 8080 --strictPort`.

**Caution:** if your Supabase database is already migrated to V3.4 this frontend works without further migration. Otherwise some other V3.4 functionality still needs the documented migrations and backend deployment.
