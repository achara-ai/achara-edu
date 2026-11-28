# Āchāra database repair notes

The uploaded migration chain creates several tables but references `study_rooms`,
`study_room_members`, `reviews`, `music_library`, and `is_room_member()` before
creating them in the Supabase migration directory. The corresponding room and
review/music SQL was present only in Drizzle migrations, which `supabase db push`
does not apply.

A new prerequisite migration was added at
`supabase/migrations/20260817000000_achara_missing_prerequisites.sql`. Its timestamp
places it before the existing 20260817131054 migration that first references the
room tables and before the 20261107000100 migration that alters `reviews` and
`study_rooms`.

The local `supabase/config.toml` project_id was changed to the linked project
`ogzuqerqardvnxpkflhv`.

## Do not push blindly

Before applying to production, inspect the complete remote migration list and
verify the project ref. Take a backup. The existing migrations include legacy
public policies that are later tightened by subsequent migrations; the full
sequence should be applied in order. Do not mark migrations as applied with
`migration repair` and do not run individual SQL files out of order.

The new prerequisite migration uses authenticated-only room membership and
trusted `app_metadata.role` for admin review access. Set admin app_metadata only
through trusted server-side tooling.

## Secrets needed by Edge Functions

- `LOVABLE_API_KEY`: used by generate-study-content, summarize-notes, and solve-question.
- `ELEVENLABS_API_KEY`: used by elevenlabs-tts.
- `LIVEKIT_API_KEY` and `LIVEKIT_API_SECRET`: required by livekit-token if the
  LiveKit token feature is used.

Never put these values in Vite environment variables or commit them to Git.
