// -----------------------------------------------------------------------------
// @file: lib/home/reminder-notifications.ts
// @purpose: Tells people about the reminders they left for themselves: a bell
//           notification and an email, once per reminder, around the start
//           of its day. Run by the daily maintenance job, which goes once a
//           day at 06:00 UTC, so it also takes reminders whose day starts in
//           the next hours: someone west of Europe hears the evening before
//           rather than a day late.
// -----------------------------------------------------------------------------

import { createNotification } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";

/** How far ahead of the job a reminder's day may start and still be sent now. */
export const REMINDER_NOTIFY_AHEAD_MS = 12 * 60 * 60 * 1000;
/** Reminders handled in one run; the rest waits for the next day. */
export const REMINDER_NOTIFY_MAX = 500;

/**
 * "Friday, December 4" for a reminder's day. The day is stored as the moment
 * it starts where its owner is, which can fall on the evening before in UTC;
 * half a day later is the right calendar day in every time zone.
 */
export function reminderDayInWords(dueAt: Date): string {
  return new Date(dueAt.getTime() + 12 * 60 * 60 * 1000).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

/** Whether a reminder set or moved now still has its notification ahead of it. */
export function notifiedAtFor(dueAt: Date, now: Date = new Date()): Date | null {
  // A reminder that is already due was just written by its owner: nothing to tell them.
  return dueAt.getTime() <= now.getTime() ? now : null;
}

export async function sendReminderNotifications(now: Date = new Date()): Promise<{ sent: number }> {
  const due = await prisma.personalReminder.findMany({
    where: {
      doneAt: null,
      notifiedAt: null,
      dueAt: { lte: new Date(now.getTime() + REMINDER_NOTIFY_AHEAD_MS) },
      user: { deletedAt: null },
    },
    orderBy: { dueAt: "asc" },
    take: REMINDER_NOTIFY_MAX,
    select: { id: true, userId: true, text: true, dueAt: true },
  });

  let sent = 0;
  for (const reminder of due) {
    // Claimed first, so a second run at the same time can't send it twice.
    const claimed = await prisma.personalReminder.updateMany({
      where: { id: reminder.id, notifiedAt: null },
      data: { notifiedAt: now },
    });
    if (!claimed.count) continue;
    await createNotification({
      userId: reminder.userId,
      type: "PERSONAL_REMINDER",
      title: reminder.text,
      message: `Your reminder for ${reminderDayInWords(reminder.dueAt)}.`,
    });
    sent += 1;
  }
  return { sent };
}
