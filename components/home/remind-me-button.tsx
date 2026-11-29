// -----------------------------------------------------------------------------
// @file: components/home/remind-me-button.tsx
// @purpose: "Remind me" on a request's page: opens a small panel to leave
//           yourself a reminder about that request (it also shows on Home),
//           and lists the reminders you already have for it.
// -----------------------------------------------------------------------------

"use client";

import { useEffect, useId, useRef, useState } from "react";

import { Button } from "@/components/admin/v2/ui";
import { REMINDER_FOCUS, ReminderForm, sendReminder } from "@/components/home/reminder-form";
import { reminderWhen, sortReminders, type PersonalReminder } from "@/lib/home/personal-reminders";

export function RemindMeButton({ ticketId }: { ticketId: string }) {
  const [open, setOpen] = useState(false);
  const [reminders, setReminders] = useState<PersonalReminder[]>([]);
  const [saved, setSaved] = useState(false);
  const wrapRef = useRef<HTMLSpanElement>(null);
  const panelId = useId();

  // What is already set for this request: the number on the button, the list in the panel.
  useEffect(() => {
    let live = true;
    fetch(`/api/reminders?ticketId=${encodeURIComponent(ticketId)}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((body: { reminders?: PersonalReminder[] } | null) => {
        if (live && body?.reminders) setReminders(body.reminders);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [ticketId]);

  // A click elsewhere or Escape closes the panel.
  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const markDone = async (reminder: PersonalReminder) => {
    const before = reminders;
    setReminders(before.filter((item) => item.id !== reminder.id));
    try {
      await sendReminder(`/api/reminders/${reminder.id}`, "PATCH", { done: true });
    } catch {
      setReminders(before);
    }
  };

  return (
    <span ref={wrapRef} className="relative inline-block">
      <Button
        onClick={() => {
          setOpen((shown) => !shown);
          setSaved(false);
        }}
        aria-expanded={open}
        aria-controls={panelId}
      >
        Remind me{reminders.length ? ` (${reminders.length})` : ""}
      </Button>
      {open ? (
        <div
          id={panelId}
          role="group"
          aria-label="Remind me about this request"
          className="absolute top-12 right-0 z-40 w-[min(92vw,560px)] rounded-2xl border border-[var(--av2-border)] bg-[var(--av2-surface)] p-5 text-left shadow-xl"
        >
          <p className="mb-3 text-base font-semibold">Remind me about this request</p>
          <ReminderForm
            ticketId={ticketId}
            onAdded={(reminder) => {
              setReminders((current) => sortReminders([...current, reminder]));
              setSaved(true);
            }}
          />
          {saved ? (
            <p role="status" className="mt-2 text-sm text-[var(--av2-text-2)]">
              Saved. It is also on your Home page under Your reminders.
            </p>
          ) : null}
          {reminders.length ? (
            <ul className="mt-4 border-t border-[var(--av2-border)]">
              {reminders.map((reminder) => (
                <li
                  key={reminder.id}
                  className="flex items-center gap-3 border-b border-[var(--av2-border)] py-2 last:border-b-0 last:pb-0"
                >
                  <p className="min-w-0 flex-1 text-sm leading-5 [overflow-wrap:anywhere]">
                    {reminder.text}
                  </p>
                  <span className="text-[13px] whitespace-nowrap text-[var(--av2-text-2)]">
                    {reminderWhen(reminder)}
                  </span>
                  <button
                    type="button"
                    onClick={() => void markDone(reminder)}
                    className={`rounded text-[13px] font-semibold text-[var(--av2-link)] hover:underline ${REMINDER_FOCUS}`}
                  >
                    Done
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </span>
  );
}
