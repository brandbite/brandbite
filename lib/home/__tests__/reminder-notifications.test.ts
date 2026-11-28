// @vitest-environment node
// A reminder is told to its owner once, around the start of its day, by the
// daily job. One written for today, or already past, is not announced.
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
  notifiedAtFor,
  REMINDER_NOTIFY_AHEAD_MS,
  reminderDayInWords,
  sendReminderNotifications,
} from "../reminder-notifications";

const NOW = new Date("2026-12-04T06:00:00Z");

beforeEach(() => {
  vi.clearAllMocks();
  reminders.findMany.mockResolvedValue([]);
  reminders.updateMany.mockResolvedValue({ count: 1 });
  createNotification.mockResolvedValue(undefined);
});

describe("reminderDayInWords", () => {
  it("names the owner's calendar day, wherever they are", () => {
    // Friday 4 December starts at these moments in Berlin, New York and Tokyo.
    expect(reminderDayInWords(new Date("2026-12-03T23:00:00Z"))).toBe("Friday, December 4");
    expect(reminderDayInWords(new Date("2026-12-04T05:00:00Z"))).toBe("Friday, December 4");
    expect(reminderDayInWords(new Date("2026-12-03T15:00:00Z"))).toBe("Friday, December 4");
  });
});

describe("notifiedAtFor", () => {
  it("leaves a coming reminder to be announced, and not one that is already due", () => {
    expect(notifiedAtFor(new Date("2026-12-05T00:00:00Z"), NOW)).toBeNull();
    expect(notifiedAtFor(new Date("2026-12-04T00:00:00Z"), NOW)).toEqual(NOW);
    expect(notifiedAtFor(new Date("2026-11-30T00:00:00Z"), NOW)).toEqual(NOW);
  });
});

describe("sendReminderNotifications", () => {
  it("looks for open, untold reminders whose day has started or starts within hours", async () => {
    await sendReminderNotifications(NOW);
    expect(reminders.findMany.mock.calls[0][0].where).toEqual({
      doneAt: null,
      notifiedAt: null,
      dueAt: { lte: new Date(NOW.getTime() + REMINDER_NOTIFY_AHEAD_MS) },
      user: { deletedAt: null },
    });
  });

  it("tells each owner once, with the reminder's own words and day", async () => {
    reminders.findMany.mockResolvedValue([
      {
        id: "r1",
        userId: "user-1",
        text: "Send the logo files",
        dueAt: new Date("2026-12-03T23:00:00Z"),
      },
    ]);
    expect(await sendReminderNotifications(NOW)).toEqual({ sent: 1 });
    expect(reminders.updateMany).toHaveBeenCalledWith({
      where: { id: "r1", notifiedAt: null },
      data: { notifiedAt: NOW },
    });
    expect(createNotification).toHaveBeenCalledWith({
      userId: "user-1",
      type: "PERSONAL_REMINDER",
      title: "Send the logo files",
      message: "Your reminder for Friday, December 4.",
    });
  });

  it("sends nothing for a reminder another run already took", async () => {
    reminders.findMany.mockResolvedValue([
      { id: "r1", userId: "user-1", text: "Call", dueAt: new Date("2026-12-04T00:00:00Z") },
    ]);
    reminders.updateMany.mockResolvedValue({ count: 0 });
    expect(await sendReminderNotifications(NOW)).toEqual({ sent: 0 });
    expect(createNotification).not.toHaveBeenCalled();
  });
});
