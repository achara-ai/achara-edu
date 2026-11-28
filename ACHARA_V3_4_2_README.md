# ĀCHĀRA V3.4.2 — ElevenLabs speech + diagram visibility

## Included
- ElevenLabs Text-to-Speech replaces the previous Google Cloud TTS invocation in `achara-tts`.
- ElevenLabs Scribe v3 speech-to-text: `achara-stt` receives a short user-authorized microphone recording (max 20 seconds), with authentication and file limits.
- Both floating Copilot microphone and main voice button use the same STT function; a second tap stops a recording, otherwise auto-stop at 20 seconds.
- Language preference, male/female preference, and speech speed are sent to the TTS endpoint. Hinglish automatically uses mixed-language speech. Different supported languages depend on ElevenLabs voices and model availability.
- Existing local UI sound effects (with speech priority) are kept; ElevenLabs Sound Effects API is **not** called per task to preserve free credits.
- **Diagram display fix:** generated image is visible by default instead of hidden behind image-toggle button.

## Supabase
Your API key stays in Supabase Edge Function Secrets as `ELEVENLABS_API_KEY`; do not put it in `.env` or GitHub.

From project root after linking Supabase:

```bash
npx supabase functions deploy achara-tts --no-verify-jwt
npx supabase functions deploy achara-stt --no-verify-jwt
```

`--no-verify-jwt` is required only if your Supabase project uses newer publishable keys and edge JWT verification rejects them. Both functions **independently validate** the signed-in user via `supabase.auth.getUser()`.

Check **ElevenLabs free credits** — speech consumes them. These functions do not include a user-based rate limit beyond authenticated access and audio/text caps; set a small per-key credit budget and do not publicly deploy until rate limiting is added.

**Diagram image generation** is separate from ElevenLabs. You must have `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in Supabase Secrets, and deploy the existing `generate-study-content` function for backend fixes. If no image is returned, inspect Supabase function logs and the status of Cloudflare Workers AI. The app can still show labelled Mermaid SVG diagrams from Gemini content.

## Run on Kali
Extract ZIP to `~/Downloads/ACHARA_V3_4_2`. Copy `.env` from your V3.4.1 project into the new folder, then `npm install --no-audit --no-fund && npm run dev -- --port 8080 --strictPort`.

## Not confirmed
This artifact is not a live integration certification: TTS voices, Scribe response accuracy, Cloudflare image generation, and Supabase auth have not been tested using your account. Voice identifiers come from the previous source and must be confirmed accessible in your ElevenLabs account. Voice quality differs by language.
