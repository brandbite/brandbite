// @vitest-environment node
// A reminder is told to its owner once, when its `notifyAt` has come: by the
// schedule for everyone, and for one person as their bell refreshes.
import { beforeEach, describe, expect, it, vi } from "vitest";

const { createNotification, reminders } = vi.hoisted(() => ({
  createNotification: vi.fn(),
  reminders: { findMany: vi.fn(), updateMany: vi.fn() },
}));

vi.mock("@/lib/notifications", () => ({
  createNotification: (...args: unknown[]) => createNotification(...args),
}));
vi.mock("@/lib/prisma", () => ({ prisma: { personalReminder: reminders } }));

import {
  howSoon,
  reminderDayInWords,
  reminderMessage,
  sendReminderNotifications,
} from "../reminder-notifications";

const NOW = new Date("2026-12-04T13:00:00Z");
const row = (over: Record<string, unknown> = {}) => ({
  id: "r1",
  userId: "user-1",
  text: "Send the logo files",
  dueAt: new Date("2026-12-04T14:00:00Z"),
  hasTime: true,
  notifyAt: new Date("2026-12-04T13:00:00Z"),
  ticketId: null,
  user: { timezone: "Europe/Istanbul" },
  ...over,
});

beforeEach(() => {
  vi.clearAllMocks();
  reminders.findMany.mockResolvedValue([]);
  reminders.updateMany.mockResolvedValue({ count: 1 });
  createNotification.mockResolvedValue(undefined);
});

describe("the words of a reminder notification", () => {
  it("names the owner's calendar day for a reminder without a time", () => {
    // Friday 4 December starts at these moments in Berlin, New York and Tokyo.
    expect(reminderDayInWords(new Date("2026-12-03T23:00:00Z"))).toBe("Friday, December 4");
    expect(reminderDayInWords(new Date("2026-12-04T05:00:00Z"))).toBe("Friday, December 4");
    expect(reminderDayInWords(new Date("2026-12-03T15:00:00Z"))).toBe("Friday, December 4");
    expect(
      reminderMessage({ dueAt: new Date("2026-12-03T23:00:00Z"), hasTime: false }, NOW, null),
    ).toBe("Your reminder for Friday, December 4.");
  });

  it("says how far off a timed reminder is", () => {
    const due = new Date("2026-12-04T14:00:00Z");
    expect(howSoon(due, new Date("2026-12-04T14:00:00Z"))).toBe("now");
    expect(howSoon(due, new Date("2026-12-04T13:30:00Z"))).toBe("in 30 minutes");
    expect(howSoon(due, new Date("2026-12-04T13:00:00Z"))).toBe("in 1 hour");
    expect(howSoon(due, new Date("2026-12-04T12:00:00Z"))).toBe("in 2 hours");
    expect(howSoon(due, new Date("2026-12-04T08:00:00Z"))).toBe("in 6 hours");
    expect(howSoon(due, new Date("2026-12-03T14:00:00Z"))).toBe("in 1 day");
  });

  it("gives the clock time in the owner's time zone when it is known", () => {
    const reminder = { dueAt: new Date("2026-12-04T14:00:00Z"), hasTime: true };
    expect(reminderMessage(reminder, NOW, "Europe/Istanbul")).toBe(
      "Your reminder is in 1 hour, at 5:00 PM.",
    );
    expect(reminderMessage(reminder, NOW, null)).toBe("Your reminder is in 1 hour.");
    expect(reminderMessage(reminder, reminder.dueAt, "Europe/Istanbul")).toBe(
      "Your reminder for 5:00 PM: it's time.",
    );
    expect(reminderMessage(reminder, NOW, "Not/AZone")).toBe("Your reminder is in 1 hour.");
  });
});

describe("sendReminderNotifications", () => {
  it("looks for open reminders whose moment to tell has come, for everyone", async () => {
    await sendReminderNotifications(NOW);
    expect(reminders.findMany.mock.calls[0][0].where).toEqual({
      doneAt: null,
      notifyAt: { lte: NOW },
      user: { deletedAt: null },
    });
  });

  it("looks only at one person's when their bell asks", async () => {
    await sendReminderNotifications(NOW, "user-7");
    expect(reminders.findMany.mock.calls[0][0].where).toEqual({
      doneAt: null,
      notifyAt: { lte: NOW },
      userId: "user-7",
    });
  });

  it("tells the owner once, in the reminder's own words", async () => {
    reminders.findMany.mockResolvedValue([row()]);
    expect(await sendReminderNotifications(NOW)).toEqual({ sent: 1 });
    expect(reminders.updateMany).toHaveBeenCalledWith({
      where: { id: "r1", notifyAt: new Date("2026-12-04T13:00:00Z") },
      data: { notifyAt: null, notifiedAt: NOW },
    });
    expect(createNotification).toHaveBeenCalledWith({
      userId: "user-1",
      type: "PERSONAL_REMINDER",
      title: "Send the logo files",
      message: "Your reminder is in 1 hour, at 5:00 PM.",
      awaitEmail: true,
    });
  });

  it("carries the request a reminder is about, so the notice opens it", async () => {
    reminders.findMany.mockResolvedValue([row({ ticketId: "t1" })]);
    await sendReminderNotifications(NOW);
    expect(createNotification.mock.calls[0][0]).toMatchObject({ ticketId: "t1" });
  });

  it("sends nothing for a reminder another run already took", async () => {
    reminders.findMany.mockResolvedValue([row()]);
    reminders.updateMany.mockResolvedValue({ count: 0 });
    expect(await sendReminderNotifications(NOW)).toEqual({ sent: 0 });
    expect(createNotification).not.toHaveBeenCalled();
  });
});
