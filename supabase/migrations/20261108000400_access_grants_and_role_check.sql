-- Explicit permissions for authenticated students.
-- RLS policies continue to control which rows each student can access.

GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.study_history TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.tasks TO authenticated;

GRANT SELECT, INSERT, UPDATE
ON TABLE public.focus_sessions TO authenticated;

GRANT SELECT, INSERT, UPDATE
ON TABLE public.focus_goals TO authenticated;

GRANT SELECT, INSERT, UPDATE
ON TABLE public.student_profiles TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.study_daily_targets TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.push_subscriptions TO authenticated;

-- Keep service-role access explicit for server-side operations.
GRANT ALL ON TABLE
  public.study_history,
  public.tasks,
  public.focus_sessions,
  public.focus_goals,
  public.student_profiles,
  public.study_daily_targets,
  public.push_subscriptions
TO service_role;

-- Users may check their own role, but not probe another user's role.
CREATE OR REPLACE FUNCTION public.has_role(
  _user_id uuid,
  _role public.app_role
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    auth.uid() IS NOT NULL
    AND auth.uid() = _user_id
    AND EXISTS (
      SELECT 1
      FROM public.user_roles
      WHERE user_id = auth.uid()
        AND role = _role
    );
$$;

REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role)
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role)
TO authenticated;
