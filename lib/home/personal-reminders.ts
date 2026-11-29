// -----------------------------------------------------------------------------
// @file: lib/home/personal-reminders.ts
// @purpose: Notes people leave for themselves ("remind me to…"): the days
//           and times they can be set for, how a moment is worded, when the
//           owner is told, and their limits. A reminder is for a day, and for
//           a time of day when one is given. It can point at a request. Pure,
//           shared by the card, the request pages and the API.
// -----------------------------------------------------------------------------

export const REMINDER_TEXT_MAX = 140;
/** Open reminders one person can have. */
export const REMINDERS_MAX = 50;

export type PersonalReminder = {
  id: string;
  text: string;
  /** With a time: that moment. Without: the start of its day where its owner is. */
  dueAt: string;
  hasTime: boolean;
  /** How long before `dueAt` the owner is told; 0 is at that time. */
  notifyBeforeMinutes: number;
  /** The request it is about, when it has one. */
  ticket: { id: string; title: string; code: string } | null;
};

export type ReminderPreset = "today" | "tomorrow" | "threeDays" | "nextWeek";

export const REMINDER_PRESETS: { id: ReminderPreset; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "tomorrow", label: "Tomorrow" },
  { id: "threeDays", label: "In 3 days" },
  { id: "nextWeek", label: "Next week" },
];

/** How long before its moment a reminder can be announced. */
export const NOTIFY_BEFORE_OPTIONS: { minutes: number; label: string }[] = [
  { minutes: 0, label: "At that time" },
  { minutes: 60, label: "1 hour before" },
  { minutes: 120, label: "2 hours before" },
  { minutes: 360, label: "6 hours before" },
  { minutes: 1440, label: "1 day before" },
];

/** A reminder for a day without a time is announced at this hour of that day. */
export const DAY_NOTIFY_HOUR = 9;

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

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

/** A day with a time typed into a time field ("15:30") put on it; null when the time isn't one. */
export function atTime(day: Date, time: string): Date | null {
  const match = /^(\d{2}):(\d{2})$/.exec(time);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), hours, minutes);
}

/** A moment as a time field wants it: "15:30". */
export function timeForInput(date: Date): string {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

/** Whole days from today to the reminder's day: 0 today, negative when it has passed. */
export function daysUntil(dueAt: string, now: Date = new Date()): number {
  const due = startOfDay(new Date(dueAt)).getTime();
  return Math.round((due - startOfDay(now).getTime()) / DAY);
}

type Moment = Pick<PersonalReminder, "dueAt" | "hasTime">;

/** A reminder is due from its day on, or from its time when it has one. */
export function isDue(reminder: Moment, now: Date = new Date()): boolean {
  if (reminder.hasTime) return new Date(reminder.dueAt).getTime() <= now.getTime();
  return daysUntil(reminder.dueAt, now) <= 0;
}

/** Its moment has gone by: a past day, or a time earlier today. */
export function isPast(reminder: Moment, now: Date = new Date()): boolean {
  if (reminder.hasTime) return new Date(reminder.dueAt).getTime() < now.getTime();
  return daysUntil(reminder.dueAt, now) < 0;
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

/** "Today, 3:00 PM", "Tomorrow", "Fri, Dec 4, 9:30 AM": the day, and the time when it has one. */
export function reminderWhen(reminder: Moment, now: Date = new Date()): string {
  const day = reminderDay(reminder.dueAt, now);
  if (!reminder.hasTime) return day;
  const time = new Date(reminder.dueAt).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
  return `${day}, ${time}`;
}

/** Earliest moment first. */
export function sortReminders<T extends { dueAt: string }>(reminders: T[]): T[] {
  return [...reminders].sort((a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime());
}

/** Text as it is stored: one line, trimmed, within the limit; null when empty. */
export function cleanReminderText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  return value.replace(/\s+/g, " ").trim().slice(0, REMINDER_TEXT_MAX) || null;
}

/** A moment sent by the page, or null when it isn't a date within a sensible range. */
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

/** One of the offered lead times; anything else counts as "at that time". */
export function readNotifyBefore(value: unknown): number {
  return NOTIFY_BEFORE_OPTIONS.some((option) => option.minutes === value) ? (value as number) : 0;
}

/**
 * When a reminder's owner is told, or null when there is nothing left to
 * tell. With a time, that is the lead time before it; a lead time that has
 * already gone by falls back to the moment itself. Without a time it is nine
 * in the morning of its day (or of the day before, with "1 day before").
 * A reminder that is already due was just written by its owner: null.
 */
export function nextNotifyAt(
  dueAt: Date,
  hasTime: boolean,
  notifyBeforeMinutes: number,
  now: Date = new Date(),
): Date | null {
  const moment = hasTime ? dueAt.getTime() : dueAt.getTime() + DAY_NOTIFY_HOUR * 60 * MINUTE;
  if (moment <= now.getTime()) return null;
  const early = moment - notifyBeforeMinutes * MINUTE;
  return new Date(early > now.getTime() ? early : moment);
}
