// -----------------------------------------------------------------------------
// @file: components/home/reminders-card.tsx
// @purpose: "Your reminders" on the dashboard Home, for customers and
//           creatives: notes a person leaves for themselves for a day, with a
//           time and a request when they want. A reminder shows as due from
//           its moment on, and can be marked done (with an undo), snoozed or
//           deleted. Only its owner sees it.
// -----------------------------------------------------------------------------

"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

import {
  REMINDER_FOCUS,
  ReminderForm,
  sendReminder,
  type ReminderRequest,
} from "@/components/home/reminder-form";
import {
  atTime,
  isDue,
  isPast,
  presetDay,
  REMINDER_PRESETS,
  reminderWhen,
  sortReminders,
  timeForInput,
  type PersonalReminder,
  type ReminderPreset,
} from "@/lib/home/personal-reminders";

const SHOWN = 5;

type Snooze = ReminderPreset | "hour";

const icon = (d: string, size = 18) => (
  <svg
    aria-hidden
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="shrink-0"
  >
    <path d={d} />
  </svg>
);
const BELL = "M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6zM10 19a2 2 0 0 0 4 0";
const CHECK = "M5 12.5l4.5 4.5L19 7.5";
const CLOSE = "M6 6l12 12M18 6L6 18";

/** Where a snoozed reminder lands: an hour from now, or the chosen day at the time it had. */
export function snoozedMoment(
  reminder: Pick<PersonalReminder, "dueAt" | "hasTime">,
  snooze: Snooze,
  now: Date = new Date(),
): { dueAt: string; hasTime: boolean } {
  if (snooze === "hour") {
    return { dueAt: new Date(now.getTime() + 60 * 60 * 1000).toISOString(), hasTime: true };
  }
  const day = presetDay(snooze, now);
  const kept = reminder.hasTime ? atTime(day, timeForInput(new Date(reminder.dueAt))) : null;
  return { dueAt: (kept ?? day).toISOString(), hasTime: Boolean(kept) };
}

export function RemindersCard({
  role,
  requests,
}: {
  role: "customer" | "creative";
  /** Open requests a new reminder can be linked to. */
  requests?: ReminderRequest[];
}) {
  const [reminders, setReminders] = useState<PersonalReminder[] | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  /** The reminder just marked done, while its undo is on offer. */
  const [undo, setUndo] = useState<PersonalReminder | null>(null);
  const undoTimer = useRef<number | null>(null);
  const titleId = useId();

  useEffect(() => {
    let live = true;
    fetch("/api/reminders", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((body: { reminders?: PersonalReminder[] } | null) => {
        if (live) setReminders(body?.reminders ?? []);
      })
      .catch(() => {
        if (live) setReminders([]);
      });
    return () => {
      live = false;
      if (undoTimer.current) window.clearTimeout(undoTimer.current);
    };
  }, []);

  const failed = (error: unknown, fallback: string) =>
    setFailure((error instanceof Error && error.message) || fallback);

  const markDone = async (reminder: PersonalReminder) => {
    const before = reminders ?? [];
    setReminders(before.filter((item) => item.id !== reminder.id));
    setFailure(null);
    try {
      await sendReminder(`/api/reminders/${reminder.id}`, "PATCH", { done: true });
      setUndo(reminder);
      if (undoTimer.current) window.clearTimeout(undoTimer.current);
      undoTimer.current = window.setTimeout(() => setUndo(null), 8000);
    } catch (error) {
      setReminders(before);
      failed(error, "The reminder couldn't be marked done.");
    }
  };

  const bringBack = async (reminder: PersonalReminder) => {
    setUndo(null);
    try {
      await sendReminder(`/api/reminders/${reminder.id}`, "PATCH", { done: false });
      setReminders((current) => sortReminders([...(current ?? []), reminder]));
    } catch (error) {
      failed(error, "The reminder couldn't be brought back.");
    }
  };

  const snooze = async (reminder: PersonalReminder, choice: Snooze) => {
    const before = reminders ?? [];
    const moved = snoozedMoment(reminder, choice);
    setReminders(
      sortReminders(before.map((item) => (item.id === reminder.id ? { ...item, ...moved } : item))),
    );
    setFailure(null);
    try {
      await sendReminder(`/api/reminders/${reminder.id}`, "PATCH", moved);
    } catch (error) {
      setReminders(before);
      failed(error, "The reminder couldn't be moved.");
    }
  };

  const remove = async (reminder: PersonalReminder) => {
    const before = reminders ?? [];
    setReminders(before.filter((item) => item.id !== reminder.id));
    setFailure(null);
    try {
      await sendReminder(`/api/reminders/${reminder.id}`, "DELETE");
    } catch (error) {
      setReminders(before);
      failed(error, "The reminder couldn't be deleted.");
    }
  };

  const list = reminders ?? [];
  const due = list.filter((item) => isDue(item)).length;
  const visible = showAll ? list : list.slice(0, SHOWN);

  return (
    <section
      aria-labelledby={titleId}
      className="min-w-0 rounded-2xl border border-[var(--av2-border)] bg-[var(--av2-surface)] p-6"
    >
      <div className="mb-4 flex items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--av2-lavender-bg)] text-[var(--av2-text)]">
          {icon(BELL, 20)}
        </span>
        <h2 id={titleId} className="text-[22px] leading-7 font-semibold">
          Your reminders
        </h2>
        {due > 0 ? (
          <span
            aria-label={`${due} due`}
            className="inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-[var(--av2-selected)] px-2 text-sm font-semibold text-[var(--av2-link)] tabular-nums"
          >
            {due}
          </span>
        ) : null}
      </div>

      <ReminderForm
        requests={requests}
        onAdded={(reminder) =>
          setReminders((current) => sortReminders([...(current ?? []), reminder]))
        }
      />

      {failure ? (
        <p role="alert" className="mt-2 text-sm font-medium text-[var(--av2-error-text)]">
          {failure}
        </p>
      ) : null}

      {undo ? (
        <p role="status" className="mt-3 text-sm text-[var(--av2-text-2)]">
          Marked done: “{undo.text}”.{" "}
          <button
            type="button"
            onClick={() => void bringBack(undo)}
            className={`rounded font-semibold text-[var(--av2-link)] underline underline-offset-2 ${REMINDER_FOCUS}`}
          >
            Undo
          </button>
        </p>
      ) : null}

      {reminders === null ? null : list.length === 0 ? (
        <p className="mt-3 text-sm text-[var(--av2-text-2)]">
          Leave yourself a note for a day, with a time if you like. You get a notification and an
          email when it comes, and only you see it.
        </p>
      ) : (
        <ul className="mt-4 border-t border-[var(--av2-border)]">
          {visible.map((reminder) => (
            <li
              key={reminder.id}
              className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-[var(--av2-border)] py-2.5 last:border-b-0 last:pb-0"
            >
              <button
                type="button"
                aria-label={`Mark done: ${reminder.text}`}
                title="Mark done"
                onClick={() => void markDone(reminder)}
                className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[var(--av2-border)] text-transparent hover:border-[var(--av2-accent)] hover:text-[var(--av2-link)] ${REMINDER_FOCUS}`}
              >
                {icon(CHECK, 16)}
              </button>
              <div className="min-w-[160px] flex-1">
                <p className="text-[15px] leading-6 [overflow-wrap:anywhere]">{reminder.text}</p>
                {reminder.ticket ? (
                  <Link
                    href={`/${role}/tickets/${reminder.ticket.id}`}
                    className={`inline-block max-w-full truncate rounded text-[13px] leading-5 font-medium text-[var(--av2-link)] hover:underline ${REMINDER_FOCUS}`}
                  >
                    {reminder.ticket.code} · {reminder.ticket.title}
                  </Link>
                ) : null}
              </div>
              <span
                className={`text-sm font-medium whitespace-nowrap ${
                  isPast(reminder)
                    ? "text-[var(--av2-error-text)]"
                    : isDue(reminder)
                      ? "text-[var(--av2-link)]"
                      : "text-[var(--av2-text-2)]"
                }`}
              >
                {reminderWhen(reminder)}
              </span>
              <select
                aria-label={`Snooze: ${reminder.text}`}
                value=""
                onChange={(event) => {
                  if (event.target.value) void snooze(reminder, event.target.value as Snooze);
                }}
                className={`h-8 rounded-lg border border-[var(--av2-border)] bg-[var(--av2-surface)] px-2 text-[13px] text-[var(--av2-text-2)] ${REMINDER_FOCUS}`}
              >
                <option value="">Snooze</option>
                <option value="hour">In 1 hour</option>
                {REMINDER_PRESETS.filter((preset) => preset.id !== "today").map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                aria-label={`Delete: ${reminder.text}`}
                title="Delete"
                onClick={() => void remove(reminder)}
                className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[var(--av2-text-2)] hover:bg-[var(--av2-bg)] hover:text-[var(--av2-text)] ${REMINDER_FOCUS}`}
              >
                {icon(CLOSE, 16)}
              </button>
            </li>
          ))}
        </ul>
      )}

      {list.length > SHOWN ? (
        <button
          type="button"
          aria-expanded={showAll}
          onClick={() => setShowAll((all) => !all)}
          className={`mt-3 rounded text-sm font-semibold text-[var(--av2-link)] ${REMINDER_FOCUS}`}
        >
          {showAll ? "Show fewer" : `Show all ${list.length}`}
        </button>
      ) : null}
    </section>
  );
}
