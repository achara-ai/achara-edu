# ACHARA V3.2 Copilot Recitation/Error-Context Patch

- Default Gemini model is `gemini-3.5-flash-lite`, confirmed by user direct API test to return HTTP 200. Optional server secret `GEMINI_MODEL` can override.
- The old fixed temperature 0.3 was removed; Gemini uses its model default.
- Previous error banners are excluded from model conversation history.
- Page notes are only forwarded to the model when the student refers to displayed page contents.
- Gemini RECITATION is reported as a provider interruption, not a fake answer; this patch does NOT disable any provider safeguards.

From the extracted project folder run:
  npx supabase functions deploy copilot-chat --no-verify-jwt

WARNING: --no-verify-jwt is only safe while the function's own getUser authentication verification remains intact (it does in this version).

Run the frontend with `npm run dev` after installing dependencies and configuring your existing .env. Existing .env secret values are not included in the ZIP.

Before testing, clear Copilot chat history using its trash icon; your old session may include error responses.

Only syntax/packaging validation was performed, not a live API test or full frontend compilation.
