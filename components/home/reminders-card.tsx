// -----------------------------------------------------------------------------
// @file: components/home/reminders-card.tsx
// @purpose: "Your reminders" on the dashboard Home, for customers and
//           creatives: notes a person leaves for themselves for a day. A
//           reminder shows as due from its day on, and can be marked done
//           (with an undo), moved to a later day, or deleted. Only its owner
//           sees it. When there are none the card is a single line to add one.
// -----------------------------------------------------------------------------

"use client";

import { useEffect, useId, useRef, useState } from "react";

import {
  dayFromInput,
  daysUntil,
  presetDay,
  REMINDER_PRESETS,
  REMINDER_TEXT_MAX,
  reminderDay,
  sortReminders,
  type PersonalReminder,
  type ReminderPreset,
} from "@/lib/home/personal-reminders";

const FOCUS =
  "focus-visible:ring-2 focus-visible:ring-[var(--av2-accent)] focus-visible:ring-offset-2 focus-visible:outline-none";
const FIELD = `h-10 rounded-lg border border-[var(--av2-border)] bg-[var(--av2-surface)] px-3 text-sm ${FOCUS}`;
const SHOWN = 5;

type When = ReminderPreset | "date";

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

async function send(url: string, method: string, body?: unknown): Promise<Response> {
  const res = await fetch(url, {
    method,
    ...(body === undefined
      ? {}
      : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
  if (!res.ok) {
    const answer = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(answer?.error ?? "");
  }
  return res;
}

export function RemindersCard() {
  const [reminders, setReminders] = useState<PersonalReminder[] | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [when, setWhen] = useState<When>("today");
  const [date, setDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [showAll, setShowAll] = useState(false);
  /** The reminder just marked done, while its undo is on offer. */
  const [undo, setUndo] = useState<PersonalReminder | null>(null);
  const undoTimer = useRef<number | null>(null);
  const titleId = useId();
  const textId = useId();
  const whenId = useId();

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

  const add = async () => {
    const day = when === "date" ? dayFromInput(date) : presetDay(when);
    if (!text.trim()) return setFailure("Write what to remind you of.");
    if (!day) return setFailure("Choose a day for the reminder.");
    setBusy(true);
    setFailure(null);
    try {
      const res = await send("/api/reminders", "POST", { text, dueAt: day.toISOString() });
      const body = (await res.json()) as { reminder: PersonalReminder };
      setReminders((current) => sortReminders([...(current ?? []), body.reminder]));
      setText("");
    } catch (error) {
      failed(error, "The reminder couldn't be saved.");
    } finally {
      setBusy(false);
    }
  };

  const markDone = async (reminder: PersonalReminder) => {
    const before = reminders ?? [];
    setReminders(before.filter((item) => item.id !== reminder.id));
    setFailure(null);
    try {
      await send(`/api/reminders/${reminder.id}`, "PATCH", { done: true });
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
      await send(`/api/reminders/${reminder.id}`, "PATCH", { done: false });
      setReminders((current) => sortReminders([...(current ?? []), reminder]));
    } catch (error) {
      failed(error, "The reminder couldn't be brought back.");
    }
  };

  const move = async (reminder: PersonalReminder, preset: ReminderPreset) => {
    const before = reminders ?? [];
    const dueAt = presetDay(preset).toISOString();
    setReminders(
      sortReminders(before.map((item) => (item.id === reminder.id ? { ...item, dueAt } : item))),
    );
    setFailure(null);
    try {
      await send(`/api/reminders/${reminder.id}`, "PATCH", { dueAt });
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
      await send(`/api/reminders/${reminder.id}`, "DELETE");
    } catch (error) {
      setReminders(before);
      failed(error, "The reminder couldn't be deleted.");
    }
  };

  const list = reminders ?? [];
  const due = list.filter((item) => daysUntil(item.dueAt) <= 0).length;
  const visible = showAll ? list : list.slice(0, SHOWN);

  return (
    <section
      aria-labelledby={titleId}
      className="min-w-0 rounded-2xl border border-[var(--av2-border)] bg-[var(--av2-surface)] p-6"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="flex items-center gap-3">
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

        <form
          onSubmit={(event) => {
            event.preventDefault();
            void add();
          }}
          className="flex min-w-[260px] flex-1 flex-wrap items-center gap-2 lg:justify-end"
        >
          <label htmlFor={textId} className="sr-only">
            Remind me to
          </label>
          <input
            id={textId}
            type="text"
            value={text}
            maxLength={REMINDER_TEXT_MAX}
            placeholder="Remind me to…"
            onChange={(event) => {
              setText(event.target.value);
              setFailure(null);
            }}
            className={`${FIELD} min-w-[180px] flex-1 lg:max-w-[340px]`}
          />
          <label htmlFor={whenId} className="sr-only">
            When
          </label>
          <select
            id={whenId}
            value={when}
            onChange={(event) => setWhen(event.target.value as When)}
            className={FIELD}
          >
            {REMINDER_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.label}
              </option>
            ))}
            <option value="date">Pick a day</option>
          </select>
          {when === "date" ? (
            <input
              type="date"
              aria-label="Day"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className={FIELD}
            />
          ) : null}
          <button
            type="submit"
            disabled={busy}
            className={`inline-flex h-10 items-center justify-center rounded-lg border border-[var(--av2-accent)] px-4 text-sm font-semibold text-[var(--av2-link)] hover:bg-[var(--av2-selected)] disabled:opacity-60 ${FOCUS}`}
          >
            {busy ? "Adding…" : "Add"}
          </button>
        </form>
      </div>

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
            className={`rounded font-semibold text-[var(--av2-link)] underline underline-offset-2 ${FOCUS}`}
          >
            Undo
          </button>
        </p>
      ) : null}

      {reminders === null ? null : list.length === 0 ? (
        <p className="mt-3 text-sm text-[var(--av2-text-2)]">
          Leave yourself a note for a day. It shows up here from that day on, only for you.
        </p>
      ) : (
        <ul className="mt-3">
          {visible.map((reminder) => {
            const days = daysUntil(reminder.dueAt);
            return (
              <li
                key={reminder.id}
                className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-[var(--av2-border)] py-2.5 last:border-b-0 last:pb-0"
              >
                <button
                  type="button"
                  aria-label={`Mark done: ${reminder.text}`}
                  title="Mark done"
                  onClick={() => void markDone(reminder)}
                  className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[var(--av2-border)] text-transparent hover:border-[var(--av2-accent)] hover:text-[var(--av2-link)] ${FOCUS}`}
                >
                  {icon(CHECK, 16)}
                </button>
                <p className="min-w-[160px] flex-1 text-[15px] leading-6 [overflow-wrap:anywhere]">
                  {reminder.text}
                </p>
                <span
                  className={`text-sm font-medium whitespace-nowrap ${
                    days < 0
                      ? "text-[var(--av2-error-text)]"
                      : days === 0
                        ? "text-[var(--av2-link)]"
                        : "text-[var(--av2-text-2)]"
                  }`}
                >
                  {reminderDay(reminder.dueAt)}
                </span>
                <select
                  aria-label={`Move to another day: ${reminder.text}`}
                  value=""
                  onChange={(event) => {
                    if (event.target.value)
                      void move(reminder, event.target.value as ReminderPreset);
                  }}
                  className={`h-8 rounded-lg border border-[var(--av2-border)] bg-[var(--av2-surface)] px-2 text-[13px] text-[var(--av2-text-2)] ${FOCUS}`}
                >
                  <option value="">Snooze</option>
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
                  className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[var(--av2-text-2)] hover:bg-[var(--av2-bg)] hover:text-[var(--av2-text)] ${FOCUS}`}
                >
                  {icon(CLOSE, 16)}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {list.length > SHOWN ? (
        <button
          type="button"
          aria-expanded={showAll}
          onClick={() => setShowAll((all) => !all)}
          className={`mt-3 rounded text-sm font-semibold text-[var(--av2-link)] ${FOCUS}`}
        >
          {showAll ? "Show fewer" : `Show all ${list.length}`}
        </button>
      ) : null}
    </section>
  );
}
