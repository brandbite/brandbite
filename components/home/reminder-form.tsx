// -----------------------------------------------------------------------------
// @file: components/home/reminder-form.tsx
// @purpose: The form that adds a personal reminder: what to remember, the day,
//           an optional time, when to be told, and (on Home) an optional
//           request it is about. Used by the "Your reminders" card on Home
//           and by "Remind me" on a request's page, where the request is set.
// -----------------------------------------------------------------------------

"use client";

import { useId, useState } from "react";

import {
  atTime,
  dayFromInput,
  NOTIFY_BEFORE_OPTIONS,
  presetDay,
  REMINDER_PRESETS,
  REMINDER_TEXT_MAX,
  type PersonalReminder,
  type ReminderPreset,
} from "@/lib/home/personal-reminders";

export const REMINDER_FOCUS =
  "focus-visible:ring-2 focus-visible:ring-[var(--av2-accent)] focus-visible:ring-offset-2 focus-visible:outline-none";
export const REMINDER_FIELD = `h-10 rounded-lg border border-[var(--av2-border)] bg-[var(--av2-surface)] px-3 text-sm ${REMINDER_FOCUS}`;

export type ReminderRequest = { id: string; title: string; code: string };

type When = ReminderPreset | "date";

/** Sends a change to the reminders API; throws with the server's words when it is refused. */
export async function sendReminder(url: string, method: string, body?: unknown): Promise<Response> {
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

export function ReminderForm({
  ticketId,
  requests,
  defaultText = "",
  onAdded,
}: {
  /** Set on a request's page: the reminder is about that request. */
  ticketId?: string;
  /** On Home: open requests the reminder can be linked to. */
  requests?: ReminderRequest[];
  defaultText?: string;
  onAdded: (reminder: PersonalReminder) => void;
}) {
  const [text, setText] = useState(defaultText);
  const [when, setWhen] = useState<When>("today");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [before, setBefore] = useState(0);
  const [linked, setLinked] = useState("");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const textId = useId();
  const whenId = useId();
  const timeId = useId();
  const beforeId = useId();
  const linkId = useId();

  // Without a time a reminder is for the whole day: the only lead time that makes sense is a day.
  const beforeOptions = time
    ? NOTIFY_BEFORE_OPTIONS
    : NOTIFY_BEFORE_OPTIONS.filter((option) => option.minutes === 0 || option.minutes === 1440);
  const beforeValue = beforeOptions.some((option) => option.minutes === before) ? before : 0;

  const add = async () => {
    if (!text.trim()) return setFailure("Write what to remind you of.");
    const day = when === "date" ? dayFromInput(date) : presetDay(when);
    if (!day) return setFailure("Choose a day for the reminder.");
    const moment = time ? atTime(day, time) : day;
    if (!moment) return setFailure("That time isn't one we can read. Use hours and minutes.");
    if (time && moment.getTime() <= Date.now()) {
      return setFailure("That time has already passed. Choose a later one.");
    }
    setBusy(true);
    setFailure(null);
    try {
      const res = await sendReminder("/api/reminders", "POST", {
        text,
        dueAt: moment.toISOString(),
        hasTime: Boolean(time),
        notifyBeforeMinutes: beforeValue,
        ticketId: ticketId ?? (linked || null),
      });
      const body = (await res.json()) as { reminder: PersonalReminder };
      onAdded(body.reminder);
      setText(defaultText);
      setTime("");
      setBefore(0);
      setLinked("");
    } catch (error) {
      setFailure((error instanceof Error && error.message) || "The reminder couldn't be saved.");
    } finally {
      setBusy(false);
    }
  };

  const label = "mb-1 block text-xs font-semibold text-[var(--av2-text-2)]";

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void add();
      }}
    >
      <div className="flex flex-wrap items-end gap-x-3 gap-y-3">
        <div className="min-w-[220px] flex-[2]">
          <label htmlFor={textId} className={label}>
            Remind me to
          </label>
          <input
            id={textId}
            type="text"
            value={text}
            maxLength={REMINDER_TEXT_MAX}
            placeholder="e.g. send the logo files"
            onChange={(event) => {
              setText(event.target.value);
              setFailure(null);
            }}
            className={`${REMINDER_FIELD} w-full`}
          />
        </div>
        <div>
          <label htmlFor={whenId} className={label}>
            Day
          </label>
          <div className="flex gap-2">
            <select
              id={whenId}
              value={when}
              onChange={(event) => setWhen(event.target.value as When)}
              className={REMINDER_FIELD}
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
                className={REMINDER_FIELD}
              />
            ) : null}
          </div>
        </div>
        <div>
          <label htmlFor={timeId} className={label}>
            Time (optional)
          </label>
          <input
            id={timeId}
            type="time"
            value={time}
            onChange={(event) => {
              setTime(event.target.value);
              setFailure(null);
            }}
            className={REMINDER_FIELD}
          />
        </div>
        <div>
          <label htmlFor={beforeId} className={label}>
            Tell me
          </label>
          <select
            id={beforeId}
            value={beforeValue}
            onChange={(event) => setBefore(Number(event.target.value))}
            className={REMINDER_FIELD}
          >
            {beforeOptions.map((option) => (
              <option key={option.minutes} value={option.minutes}>
                {option.minutes === 0 && !time ? "That morning" : option.label}
              </option>
            ))}
          </select>
        </div>
        {!ticketId && requests?.length ? (
          <div className="min-w-[160px] flex-1">
            <label htmlFor={linkId} className={label}>
              About a request (optional)
            </label>
            <select
              id={linkId}
              value={linked}
              onChange={(event) => setLinked(event.target.value)}
              className={`${REMINDER_FIELD} w-full`}
            >
              <option value="">No request</option>
              {requests.map((request) => (
                <option key={request.id} value={request.id}>
                  {request.code} · {request.title}
                </option>
              ))}
            </select>
          </div>
        ) : null}
        <button
          type="submit"
          disabled={busy}
          className={`inline-flex h-10 items-center justify-center rounded-lg border border-[var(--av2-accent)] px-5 text-sm font-semibold text-[var(--av2-link)] hover:bg-[var(--av2-selected)] disabled:opacity-60 ${REMINDER_FOCUS}`}
        >
          {busy ? "Adding…" : "Add"}
        </button>
      </div>
      {failure ? (
        <p role="alert" className="mt-2 text-sm font-medium text-[var(--av2-error-text)]">
          {failure}
        </p>
      ) : null}
    </form>
  );
}
