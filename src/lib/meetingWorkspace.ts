export type MeetingWorkspace = "student" | "teacher";
export function meetingWorkspace(pathname: string) {
  const teacher = pathname === "/teacher/meetings" || pathname.startsWith("/teacher/meetings/");
  const mode: MeetingWorkspace = teacher ? "teacher" : "student";
  const meetingsPath = teacher ? "/teacher/meetings" : "/focus/meetings";
  return { teacher, mode, meetingsPath, homePath: teacher ? "/teacher" : "/focus", roomPath: (code: string) => `${meetingsPath}/${encodeURIComponent(code)}` };
}
// Only allow internal, well-formed teacher invitation destinations after auth.
export function teacherMeetingReturn(path: string | null): string | null {
  return path && /^\/teacher\/meetings(?:\/[A-Za-z0-9]{4,12})?\/?$/.test(path) ? path.replace(/\/$/, "") : null;
}

const RETURN_KEY = "achara-teacher-meeting-return";
export function rememberTeacherMeeting(path: string | null) {
  try {
    const safe = teacherMeetingReturn(path);
    if (safe) sessionStorage.setItem(RETURN_KEY, JSON.stringify({ path: safe, time: Date.now() }));
    else sessionStorage.removeItem(RETURN_KEY);
  } catch { /* unavailable session storage must not prevent sign-in */ }
}
export function pendingTeacherMeeting(): string | null {
  try {
    const raw = sessionStorage.getItem(RETURN_KEY);
    if (!raw) return null;
    const item = JSON.parse(raw);
    if (typeof item.path !== "string" || typeof item.time !== "number" || Date.now() - item.time > 30 * 60 * 1000 || item.time > Date.now()) return null;
    return teacherMeetingReturn(item.path);
  } catch { return null; }
}
