import type { ISODate, LocalTime } from "./types";
import { startOfWeek } from "./dates";

/**
 * Demo clock.
 *
 * The demo data set describes one realistic week, so "today" is pinned to
 * Friday 27 November 2026 - the day employees traditionally reconstruct their
 * week. Pinning the date keeps the sample records deterministic and avoids
 * server/browser hydration differences. Replace `getToday()` with the real
 * date when the app is backed by live data.
 */
export const DEMO_TODAY: ISODate = "2026-11-27";
export const DEMO_TIME: LocalTime = "14:30";

export function getToday(): ISODate {
  return DEMO_TODAY;
}

export function getCurrentWeekStart(): ISODate {
  return startOfWeek(getToday());
}

const clockState = globalThis as typeof globalThis & { __surgeDemoClockStart?: number };

/**
 * Timestamp for records created during a demo session: the simulated
 * afternoon (DEMO_TIME) advanced by the real minutes elapsed since the
 * server started, so audit entries stay ordered and consistent with the
 * simulated "Friday afternoon".
 */
export function demoTimestamp(realNow: Date = new Date()): string {
  clockState.__surgeDemoClockStart ??= realNow.getTime();
  const elapsed = Math.max(0, Math.floor((realNow.getTime() - clockState.__surgeDemoClockStart) / 60_000));
  const [h, m] = DEMO_TIME.split(":").map(Number);
  const total = Math.min(h * 60 + m + elapsed, 23 * 60 + 59);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${getToday()}T${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

export function greetingFor(time: LocalTime = DEMO_TIME): string {
  const hour = Number(time.slice(0, 2));
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}
