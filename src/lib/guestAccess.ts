import type { User } from '@supabase/supabase-js';
// Fixed hackathon demo window. Change this UTC timestamp before deployment if required.
export const GUEST_DEADLINE = Date.parse('2026-12-31T18:29:00Z');
export const GUEST_DURATION = 72 * 60 * 60 * 1000;
export const guestAvailable = (now=Date.now()) => now < GUEST_DEADLINE;
export function guestExpired(user: User | null | undefined, now=Date.now()) {
  if (!user?.is_anonymous) return false;
  const created = Date.parse(user.created_at);
  return !Number.isFinite(created) || now >= Math.min(created + GUEST_DURATION, GUEST_DEADLINE);
}
export function guestEnd(user: User) { return Math.min(Date.parse(user.created_at)+GUEST_DURATION,GUEST_DEADLINE); }
