// -----------------------------------------------------------------------------
// @file: lib/home/personal-reminders.ts
// @purpose: Notes people leave for themselves on Home ("remind me to…"): the
//           days they can be set for, how a day is worded, and their limits.
//           A reminder is for a day, not a time of day. Pure, shared by the
//           card and the API.
// -----------------------------------------------------------------------------

export const REMINDER_TEXT_MAX = 140;
/** Open reminders one person can have. */
export const REMINDERS_MAX = 50;

export type PersonalReminder = { id: string; text: string; dueAt: string };

export type ReminderPreset = "today" | "tomorrow" | "threeDays" | "nextWeek";

export const REMINDER_PRESETS: { id: ReminderPreset; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "tomorrow", label: "Tomorrow" },
  { id: "threeDays", label: "In 3 days" },
  { id: "nextWeek", label: "Next week" },
];

const DAY = 24 * 60 * 60 * 1000;

/** The start of a day in the browser's own time zone. */
export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

const addDays = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

/** The day a preset stands for. "Next week" is the coming Monday (a week on, when today is Monday). */
export function presetDay(preset: ReminderPreset, now: Date = new Date()): Date {
  const today = startOfDay(now);
  if (preset === "today") return today;
  if (preset === "tomorrow") return addDays(today, 1);
  if (preset === "threeDays") return addDays(today, 3);
  const toMonday = (8 - today.getDay()) % 7 || 7;
  return addDays(today, toMonday);
}

/** A day typed into a date field ("2026-12-04") as the start of that day here; null when it isn't one. */
export function dayFromInput(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const day = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(day.getTime()) ? null : day;
}

/** Whole days from today to the reminder's day: 0 today, negative when it has passed. */
export function daysUntil(dueAt: string, now: Date = new Date()): number {
  const due = startOfDay(new Date(dueAt)).getTime();
  return Math.round((due - startOfDay(now).getTime()) / DAY);
}

/** A reminder is due from its day on. */
export function isDue(dueAt: string, now: Date = new Date()): boolean {
  return daysUntil(dueAt, now) <= 0;
}

/** "Today", "Tomorrow", "Yesterday", "3 days ago", "Fri, Dec 4". */
export function reminderDay(dueAt: string, now: Date = new Date()): string {
  const days = daysUntil(dueAt, now);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days === -1) return "Yesterday";
  if (days < -1) return `${-days} days ago`;
  const due = new Date(dueAt);
  return due.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    ...(due.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
  });
}

/** Due ones first (oldest first), then the coming ones by day. */
export function sortReminders<T extends { dueAt: string }>(reminders: T[]): T[] {
  return [...reminders].sort((a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime());
}

/** Text as it is stored: one line, trimmed, within the limit; null when empty. */
export function cleanReminderText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  return value.replace(/\s+/g, " ").trim().slice(0, REMINDER_TEXT_MAX) || null;
}

/** A day sent by the page, or null when it isn't a date within a sensible range. */
export function readReminderDay(value: unknown, now: Date = new Date()): Date | null {
  if (typeof value !== "string") return null;
  const day = new Date(value);
  if (Number.isNaN(day.getTime())) return null;
  // Up to two days back (a time zone ahead of the server's clock) and five years on.
  if (day.getTime() < now.getTime() - 2 * DAY || day.getTime() > now.getTime() + 5 * 366 * DAY) {
    return null;
  }
  return day;
}
