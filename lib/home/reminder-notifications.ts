// -----------------------------------------------------------------------------
// @file: lib/home/reminder-notifications.ts
// @purpose: Tells people about the reminders they left for themselves: a bell
//           notification and an email, once per moment, when the reminder's
//           `notifyAt` has come (its time less the lead time its owner chose;
//           nine in the morning for a reminder without a time). Called every
//           few minutes by the reminders schedule, and for one person
//           whenever their bell asks for news, so someone with the app open
//           sees it at once.
// -----------------------------------------------------------------------------

import { createNotification } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";

/** Reminders handled in one run; the rest waits for the next one. */
export const REMINDER_NOTIFY_MAX = 200;

/**
 * "Friday, December 4" for a reminder without a time. Its day is stored as
 * the moment it starts where its owner is, which can fall on the evening
 * before in UTC; half a day later is the right calendar day everywhere.
 */
export function reminderDayInWords(dueAt: Date): string {
  return new Date(dueAt.getTime() + 12 * 60 * 60 * 1000).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

/** "in 1 hour", "in 2 hours", "tomorrow", "now": how far off a timed reminder is as it is announced. */
export function howSoon(dueAt: Date, now: Date): string {
  const minutes = Math.round((dueAt.getTime() - now.getTime()) / 60_000);
  if (minutes <= 10) return "now";
  if (minutes < 90) return minutes < 50 ? `in ${Math.round(minutes / 5) * 5} minutes` : "in 1 hour";
  const hours = Math.round(minutes / 60);
  if (hours < 20) return `in ${hours} hours`;
  if (hours <= 28) return "in 1 day";
  return `in ${Math.round(hours / 24)} days`;
}

/** The line under the reminder's own words. The owner's time zone, when known, gives the clock time. */
export function reminderMessage(
  reminder: { dueAt: Date; hasTime: boolean },
  now: Date,
  timeZone: string | null,
): string {
  if (!reminder.hasTime) return `Your reminder for ${reminderDayInWords(reminder.dueAt)}.`;
  const soon = howSoon(reminder.dueAt, now);
  let clock = "";
  if (timeZone) {
    try {
      clock = reminder.dueAt.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        timeZone,
      });
    } catch {
      // A time zone the runtime doesn't know: leave the clock time out.
    }
  }
  if (soon === "now") return clock ? `Your reminder for ${clock}: it's time.` : "It's time.";
  return clock ? `Your reminder is ${soon}, at ${clock}.` : `Your reminder is ${soon}.`;
}

/**
 * Sends what is due. With `userId`, only that person's reminders (their bell
 * asked); without, everyone's (the schedule).
 */
export async function sendReminderNotifications(
  now: Date = new Date(),
  userId?: string,
): Promise<{ sent: number }> {
  const due = await prisma.personalReminder.findMany({
    where: {
      doneAt: null,
      notifyAt: { lte: now },
      ...(userId ? { userId } : { user: { deletedAt: null } }),
    },
    orderBy: { notifyAt: "asc" },
    take: REMINDER_NOTIFY_MAX,
    select: {
      id: true,
      userId: true,
      text: true,
      dueAt: true,
      hasTime: true,
      notifyAt: true,
      ticketId: true,
      user: { select: { timezone: true } },
    },
  });

  let sent = 0;
  for (const reminder of due) {
    // Claimed first, so two runs at the same time can't send it twice.
    const claimed = await prisma.personalReminder.updateMany({
      where: { id: reminder.id, notifyAt: reminder.notifyAt },
      data: { notifyAt: null, notifiedAt: now },
    });
    if (!claimed.count) continue;
    await createNotification({
      userId: reminder.userId,
      type: "PERSONAL_REMINDER",
      title: reminder.text,
      message: reminderMessage(reminder, now, reminder.user.timezone),
      ...(reminder.ticketId ? { ticketId: reminder.ticketId } : {}),
      // The caller answers as soon as this returns; an email left running
      // would be cut off with it.
      awaitEmail: true,
    });
    sent += 1;
  }
  return { sent };
}
