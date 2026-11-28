# ĀCHĀRA V3.1 — Copilot connection diagnostic fix

Changes:
- Frontend displays actual Supabase function status and safe backend error text instead of masking every error as disconnected.
- Gemini backend distinguishes provider 400/401/403/404/429 failures, logs a short error summary server-side, and surfaces empty-model-response reasons.
- Supabase gateway JWT verification disabled for `copilot-chat` only; the handler *still requires* a user Bearer token and validates it through `supabase.auth.getUser()`. This helps with new publishable keys.

From the extracted project folder:
```sh
npm install --no-audit --no-fund
npx supabase link --project-ref ogzuqerqardvnxpkflhv
npx supabase functions deploy copilot-chat --no-verify-jwt
npm run dev
```
You must already be logged into the CLI, have correct VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in `.env`, and have GEMINI_API_KEY in the Supabase Edge Function secrets. Never share their values. Do not deploy unrelated functions or migrations for this diagnostic.

Then log into ĀCHĀRA, open Copilot, ask 'What is photosynthesis?'. The exact returned error now points to CORS, authentication, invalid Gemini key, quota, model access, or no text. Check Supabase > Edge Functions > copilot-chat > Invocations and Logs for confirmation.
