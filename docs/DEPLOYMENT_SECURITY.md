# Deployment and security checklist

1. Take a Supabase backup before applying migrations.
2. Apply migrations to a staging Supabase project first.
3. Create a private `profile-avatars` Storage bucket; add owner-only object policies before enabling avatar upload. Public avatar URLs should be used only if profile images are intended to be public.
4. Configure Google OAuth redirect URLs in Supabase and Google Cloud Console.
5. Keep Gemini, ElevenLabs, LiveKit, SMS and VAPID private keys in Supabase Edge Function Secrets.
6. Set `app_metadata.role = admin` only from a trusted server/admin process. Never trust user-editable `user_metadata` for admin privileges.
7. Audit the existing `list_all_reviews` RPC before deploying. It must check `auth.jwt()->'app_metadata'->>'role' = 'admin'` and must not expose reviews to ordinary users.
8. Use staging, rate limits, monitoring, backups and load tests before public rollout.
9. Do not claim 1,000-person webinar or crore-user capacity until tested against the selected LiveKit plan and application infrastructure.
