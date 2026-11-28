export interface FocusStreakSession {
  focus_duration: number;
  cycles_completed: number;
  created_at: string;
}

export const MINIMUM_STREAK_MINUTES = 30;

export function getLocalDateKey(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function getDailyFocusMinutes(
  sessions: FocusStreakSession[],
  dateKey?: string,
): number {
  return sessions.reduce((total, session) => {
    if (dateKey && getLocalDateKey(session.created_at) !== dateKey) {
      return total;
    }

    const duration = Math.max(0, Number(session.focus_duration) || 0);
    const cycles = Math.max(0, Number(session.cycles_completed) || 0);

    return total + duration * cycles;
  }, 0);
}

export function getQualifiedFocusDays(
  sessions: FocusStreakSession[],
): Set<string> {
  const dailyTotals = new Map<string, number>();

  for (const session of sessions) {
    const dateKey = getLocalDateKey(session.created_at);
    const duration = Math.max(0, Number(session.focus_duration) || 0);
    const cycles = Math.max(0, Number(session.cycles_completed) || 0);

    dailyTotals.set(
      dateKey,
      (dailyTotals.get(dateKey) || 0) + duration * cycles,
    );
  }

  return new Set(
    [...dailyTotals.entries()]
      .filter(([, minutes]) => minutes >= MINIMUM_STREAK_MINUTES)
      .map(([date]) => date),
  );
}

export function hasQualifiedToday(
  sessions: FocusStreakSession[],
  now: Date = new Date(),
): boolean {
  const today = getLocalDateKey(now);
  return getDailyFocusMinutes(sessions, today) >= MINIMUM_STREAK_MINUTES;
}

export function getCurrentFocusStreak(
  sessions: FocusStreakSession[],
  now: Date = new Date(),
): number {
  const qualifiedDays = getQualifiedFocusDays(sessions);
  const today = new Date(now);

  // Today's streak is earned only after 30 saved minutes.
  // Until then, yesterday's streak remains active during today.
  if (!qualifiedDays.has(getLocalDateKey(today))) {
    today.setDate(today.getDate() - 1);
  }

  let streak = 0;

  for (let i = 0; i < 3650; i++) {
    const dateKey = getLocalDateKey(today);

    if (!qualifiedDays.has(dateKey)) break;

    streak++;
    today.setDate(today.getDate() - 1);
  }

  return streak;
}
