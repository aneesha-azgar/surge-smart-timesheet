import type { ISODate, LocalTime } from "./types";

/**
 * Calendar helpers that operate on ISO date strings in UTC, so the same input
 * always formats identically on the server and in the browser.
 */

const DAY_MS = 86_400_000;

export function parseISODate(date: ISODate): Date {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function toISODate(date: Date): ISODate {
  return date.toISOString().slice(0, 10);
}

export function isValidISODate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = parseISODate(value);
  return !Number.isNaN(parsed.getTime()) && toISODate(parsed) === value;
}

export function addDays(date: ISODate, days: number): ISODate {
  return toISODate(new Date(parseISODate(date).getTime() + days * DAY_MS));
}

/** 0 = Monday ... 6 = Sunday */
export function weekdayIndex(date: ISODate): number {
  return (parseISODate(date).getUTCDay() + 6) % 7;
}

export function isWeekend(date: ISODate): boolean {
  return weekdayIndex(date) >= 5;
}

export function startOfWeek(date: ISODate): ISODate {
  return addDays(date, -weekdayIndex(date));
}

export function weekDates(weekStart: ISODate): ISODate[] {
  return Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
}

export function daysBetweenInclusive(start: ISODate, end: ISODate): ISODate[] {
  const out: ISODate[] = [];
  for (let d = start; d <= end; d = addDays(d, 1)) out.push(d);
  return out;
}

export function compareDates(a: ISODate, b: ISODate): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function rangesOverlap(aStart: ISODate, aEnd: ISODate, bStart: ISODate, bEnd: ISODate): boolean {
  return aStart <= bEnd && bStart <= aEnd;
}

export function isoWeekNumber(date: ISODate): number {
  const d = parseISODate(date);
  const thursday = new Date(d.getTime() + (3 - weekdayIndex(date)) * DAY_MS);
  const yearStart = new Date(Date.UTC(thursday.getUTCFullYear(), 0, 1));
  return Math.ceil(((thursday.getTime() - yearStart.getTime()) / DAY_MS + 1) / 7);
}

export function minutesBetween(start: LocalTime, end: LocalTime): number {
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  return eh * 60 + em - (sh * 60 + sm);
}

const formatters = {
  weekdayShort: new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" }),
  dayMonth: new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }),
  dayMonthYear: new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }),
  long: new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }),
};

/** "Fri" */
export function formatWeekday(date: ISODate): string {
  return formatters.weekdayShort.format(parseISODate(date));
}

/** "27 Nov" */
export function formatDayMonth(date: ISODate): string {
  return formatters.dayMonth.format(parseISODate(date));
}

/** "Fri 27 Nov" */
export function formatShortDate(date: ISODate): string {
  return `${formatWeekday(date)} ${formatDayMonth(date)}`;
}

/** "27 Nov 2026" */
export function formatMediumDate(date: ISODate): string {
  return formatters.dayMonthYear.format(parseISODate(date));
}

/** "Friday 27 November 2026" */
export function formatLongDate(date: ISODate): string {
  return formatters.long.format(parseISODate(date)).replace(",", "");
}

/** "23 – 29 Nov 2026", or across months "30 Nov – 6 Dec 2026" */
export function formatWeekRange(weekStart: ISODate): string {
  const end = addDays(weekStart, 6);
  return formatDateRange(weekStart, end);
}

export function formatDateRange(start: ISODate, end: ISODate): string {
  if (start === end) return formatMediumDate(start);
  const s = parseISODate(start);
  const e = parseISODate(end);
  const sameMonth = s.getUTCMonth() === e.getUTCMonth() && s.getUTCFullYear() === e.getUTCFullYear();
  if (sameMonth) return `${s.getUTCDate()} – ${formatMediumDate(end)}`;
  return `${formatDayMonth(start)} – ${formatMediumDate(end)}`;
}

/** "14:30" -> "2:30 PM" */
export function formatTime(time: LocalTime): string {
  const [h, m] = time.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}

/** ISO timestamp ("2026-11-27T14:30") -> "Fri 27 Nov, 2:30 PM" */
export function formatTimestamp(stamp: string): string {
  const [date, time] = stamp.split("T");
  return time ? `${formatShortDate(date)}, ${formatTime(time.slice(0, 5))}` : formatShortDate(date);
}
