// @vitest-environment node
// Personal reminders: the days and times they can be set for, how a moment
// reads, when their owner is told, and the API that keeps each person to
// their own reminders and to requests they can open.
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getCurrentUser, reminders, tickets } = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  reminders: {
    findMany: vi.fn(),
    findFirst: vi.fn(),
    count: vi.fn(),
    create: vi.fn(),
    updateMany: vi.fn(),
    deleteMany: vi.fn(),
  },
  tickets: { findUnique: vi.fn() },
}));

vi.mock("@/lib/auth", () => ({ getCurrentUser: () => getCurrentUser() }));
vi.mock("@/lib/prisma", () => ({ prisma: { personalReminder: reminders, ticket: tickets } }));

import { DELETE, PATCH } from "@/app/api/reminders/[id]/route";
import { GET, POST } from "@/app/api/reminders/route";
import { requestEntries } from "@/components/dashboard/dashboard-nav";
import { snoozedMoment } from "@/components/home/reminders-card";

import {
  atTime,
  cleanReminderText,
  dayFromInput,
  daysUntil,
  isDue,
  isPast,
  nextNotifyAt,
  presetDay,
  readNotifyBefore,
  readReminderDay,
  reminderWhen,
  REMINDER_TEXT_MAX,
  REMINDERS_MAX,
  sortReminders,
  timeForInput,
} from "../personal-reminders";

// A Wednesday, mid-afternoon.
const NOW = new Date(2026, 11, 2, 15, 30);
const day = (y: number, m: number, d: number) => new Date(y, m - 1, d).toISOString();
const at = (y: number, m: number, d: number, h: number, min = 0) =>
  new Date(y, m - 1, d, h, min).toISOString();

const json = (method: string, body?: unknown, query = "") =>
  new Request(`http://localhost/api/reminders${query}`, {
    method,
    headers: { "Content-Type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  }) as never;
const withId = (id: string) => ({ params: Promise.resolve({ id }) });

const CUSTOMER = { id: "user-1", role: "CUSTOMER", activeCompanyId: "company-1" };
const ROW = {
  id: "r1",
  text: "Send files",
  dueAt: new Date("2026-12-04T14:00:00Z"),
  hasTime: true,
  notifyBeforeMinutes: 60,
  ticket: null,
};

beforeEach(() => {
  vi.clearAllMocks();
  getCurrentUser.mockResolvedValue(CUSTOMER);
  reminders.findMany.mockResolvedValue([]);
  reminders.findFirst.mockResolvedValue({
    dueAt: new Date(Date.now() + 3 * 60 * 60 * 1000),
    hasTime: true,
    notifyBeforeMinutes: 60,
  });
  reminders.count.mockResolvedValue(0);
  reminders.create.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
    ...ROW,
    ...data,
    ticket: null,
  }));
  reminders.updateMany.mockResolvedValue({ count: 1 });
  reminders.deleteMany.mockResolvedValue({ count: 1 });
  tickets.findUnique.mockResolvedValue({ companyId: "company-1", creativeId: "creative-1" });
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("reminder days and times", () => {
  it("turns each choice into the start of a day", () => {
    expect(presetDay("today", NOW)).toEqual(new Date(2026, 11, 2));
    expect(presetDay("tomorrow", NOW)).toEqual(new Date(2026, 11, 3));
    expect(presetDay("threeDays", NOW)).toEqual(new Date(2026, 11, 5));
    // "Next week" is the coming Monday; on a Monday, the one after.
    expect(presetDay("nextWeek", NOW)).toEqual(new Date(2026, 11, 7));
    expect(presetDay("nextWeek", new Date(2026, 11, 7, 9))).toEqual(new Date(2026, 11, 14));
  });

  it("reads a day and a time typed into the fields", () => {
    expect(dayFromInput("2026-12-24")).toEqual(new Date(2026, 11, 24));
    expect(dayFromInput("24/12/2026")).toBeNull();
    expect(atTime(new Date(2026, 11, 4), "15:30")).toEqual(new Date(2026, 11, 4, 15, 30));
    expect(atTime(new Date(2026, 11, 4), "25:00")).toBeNull();
    expect(atTime(new Date(2026, 11, 4), "3pm")).toBeNull();
    expect(timeForInput(new Date(2026, 11, 4, 9, 5))).toBe("09:05");
  });

  it("says a moment the way a person would", () => {
    expect(reminderWhen({ dueAt: day(2026, 12, 2), hasTime: false }, NOW)).toBe("Today");
    expect(reminderWhen({ dueAt: day(2026, 12, 3), hasTime: false }, NOW)).toBe("Tomorrow");
    expect(reminderWhen({ dueAt: day(2026, 11, 28), hasTime: false }, NOW)).toBe("4 days ago");
    expect(reminderWhen({ dueAt: day(2026, 12, 11), hasTime: false }, NOW)).toBe("Fri, Dec 11");
    expect(reminderWhen({ dueAt: at(2026, 12, 2, 17), hasTime: true }, NOW)).toBe("Today, 5:00 PM");
    expect(reminderWhen({ dueAt: at(2026, 12, 3, 9, 30), hasTime: true }, NOW)).toBe(
      "Tomorrow, 9:30 AM",
    );
    expect(daysUntil(day(2026, 12, 5), NOW)).toBe(3);
  });

  it("is due from its day, or from its time when it has one", () => {
    expect(isDue({ dueAt: day(2026, 12, 2), hasTime: false }, NOW)).toBe(true);
    expect(isDue({ dueAt: day(2026, 12, 3), hasTime: false }, NOW)).toBe(false);
    // Later today is not due yet; earlier today is, and has gone by.
    expect(isDue({ dueAt: at(2026, 12, 2, 17), hasTime: true }, NOW)).toBe(false);
    expect(isDue({ dueAt: at(2026, 12, 2, 14), hasTime: true }, NOW)).toBe(true);
    expect(isPast({ dueAt: at(2026, 12, 2, 14), hasTime: true }, NOW)).toBe(true);
    expect(isPast({ dueAt: day(2026, 12, 2), hasTime: false }, NOW)).toBe(false);
    expect(isPast({ dueAt: day(2026, 12, 1), hasTime: false }, NOW)).toBe(true);
  });

  it("lists the earliest moment first", () => {
    const sorted = sortReminders([
      { id: "c", dueAt: day(2026, 12, 9) },
      { id: "a", dueAt: day(2026, 11, 30) },
      { id: "b", dueAt: at(2026, 12, 2, 8) },
    ]);
    expect(sorted.map((item) => item.id)).toEqual(["a", "b", "c"]);
  });

  it("cleans the text and refuses moments and lead times that make no sense", () => {
    expect(cleanReminderText("  Send   the\nlogo files ")).toBe("Send the logo files");
    expect(cleanReminderText("x".repeat(500))).toHaveLength(REMINDER_TEXT_MAX);
    expect(cleanReminderText("   ")).toBeNull();
    expect(readReminderDay(day(2026, 12, 9), NOW)).toEqual(new Date(2026, 11, 9));
    expect(readReminderDay(day(2026, 11, 1), NOW)).toBeNull();
    expect(readReminderDay(day(2040, 1, 1), NOW)).toBeNull();
    expect(readReminderDay("soon", NOW)).toBeNull();
    expect(readNotifyBefore(120)).toBe(120);
    expect(readNotifyBefore(45)).toBe(0);
    expect(readNotifyBefore("60")).toBe(0);
  });
});

describe("when the owner is told", () => {
  const due = new Date(2026, 11, 4, 15, 0); // Friday 3 PM

  it("is the lead time before a timed reminder", () => {
    expect(nextNotifyAt(due, true, 0, NOW)).toEqual(due);
    expect(nextNotifyAt(due, true, 60, NOW)).toEqual(new Date(2026, 11, 4, 14, 0));
    expect(nextNotifyAt(due, true, 1440, NOW)).toEqual(new Date(2026, 11, 3, 15, 0));
  });

  it("falls back to the time itself when the lead time has already gone by", () => {
    // Set at 3:30 PM for 4 PM with "1 hour before": told at 4 PM.
    const soon = new Date(2026, 11, 2, 16, 0);
    expect(nextNotifyAt(soon, true, 60, NOW)).toEqual(soon);
  });

  it("is nine in the morning for a reminder without a time", () => {
    const friday = new Date(2026, 11, 4);
    expect(nextNotifyAt(friday, false, 0, NOW)).toEqual(new Date(2026, 11, 4, 9, 0));
    expect(nextNotifyAt(friday, false, 1440, NOW)).toEqual(new Date(2026, 11, 3, 9, 0));
  });

  it("is never for something already due as it is written", () => {
    expect(nextNotifyAt(new Date(2026, 11, 2), false, 0, NOW)).toBeNull();
    expect(nextNotifyAt(new Date(2026, 11, 2, 14, 0), true, 0, NOW)).toBeNull();
  });
});

describe("snoozing", () => {
  it("moves a timed reminder to the chosen day at the time it had", () => {
    const moved = snoozedMoment({ dueAt: at(2026, 12, 2, 10, 15), hasTime: true }, "tomorrow", NOW);
    expect(moved).toEqual({ dueAt: at(2026, 12, 3, 10, 15), hasTime: true });
  });

  it("moves a day reminder to the chosen day, and an hour on from now gets a time", () => {
    expect(snoozedMoment({ dueAt: day(2026, 12, 2), hasTime: false }, "threeDays", NOW)).toEqual({
      dueAt: day(2026, 12, 5),
      hasTime: false,
    });
    expect(snoozedMoment({ dueAt: day(2026, 12, 2), hasTime: false }, "hour", NOW)).toEqual({
      dueAt: new Date(2026, 11, 2, 16, 30).toISOString(),
      hasTime: true,
    });
  });
});

describe("/api/reminders", () => {
  const later = (hours: number) => new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();

  it("lists only the asker's open reminders, and only a request's on its page", async () => {
    reminders.findMany.mockResolvedValue([ROW]);
    expect(await (await GET(json("GET"))).json()).toEqual({
      reminders: [
        {
          id: "r1",
          text: "Send files",
          dueAt: "2026-12-04T14:00:00.000Z",
          hasTime: true,
          notifyBeforeMinutes: 60,
          ticket: null,
        },
      ],
    });
    expect(reminders.findMany.mock.calls[0][0].where).toEqual({ userId: "user-1", doneAt: null });

    await GET(json("GET", undefined, "?ticketId=t1"));
    expect(reminders.findMany.mock.calls[1][0].where).toEqual({
      userId: "user-1",
      doneAt: null,
      ticketId: "t1",
    });
  });

  it("adds a timed reminder with its lead time, and sets when to tell", async () => {
    const dueAt = later(5);
    const res = await POST(
      json("POST", {
        text: "  Call   the printer ",
        dueAt,
        hasTime: true,
        notifyBeforeMinutes: 60,
      }),
    );
    expect(res.status).toBe(201);
    const data = reminders.create.mock.calls[0][0].data;
    expect(data).toMatchObject({
      userId: "user-1",
      text: "Call the printer",
      dueAt: new Date(dueAt),
      hasTime: true,
      notifyBeforeMinutes: 60,
      ticketId: null,
    });
    expect(data.notifyAt).toEqual(new Date(new Date(dueAt).getTime() - 60 * 60 * 1000));
  });

  it("links a reminder only to a request the asker can open", async () => {
    const body = { text: "Check the proof", dueAt: later(30), ticketId: "t1" };
    expect((await POST(json("POST", body))).status).toBe(201);
    expect(reminders.create.mock.calls[0][0].data.ticketId).toBe("t1");

    // Another company's request, a missing one, and a creative's own assignment.
    tickets.findUnique.mockResolvedValue({ companyId: "company-2", creativeId: "creative-1" });
    expect((await POST(json("POST", body))).status).toBe(404);
    tickets.findUnique.mockResolvedValue(null);
    expect((await POST(json("POST", body))).status).toBe(404);
    getCurrentUser.mockResolvedValue({ id: "creative-1", role: "DESIGNER" });
    tickets.findUnique.mockResolvedValue({ companyId: "company-2", creativeId: "creative-1" });
    expect((await POST(json("POST", body))).status).toBe(201);
    tickets.findUnique.mockResolvedValue({ companyId: "company-2", creativeId: "someone-else" });
    expect((await POST(json("POST", body))).status).toBe(404);
    expect(reminders.create).toHaveBeenCalledTimes(2);
  });

  it("refuses an empty note, a missing day and one too many", async () => {
    expect((await POST(json("POST", { text: " ", dueAt: later(5) }))).status).toBe(400);
    expect((await POST(json("POST", { text: "Call" }))).status).toBe(400);
    reminders.count.mockResolvedValue(REMINDERS_MAX);
    expect((await POST(json("POST", { text: "Call", dueAt: later(5) }))).status).toBe(409);
    expect(reminders.create).not.toHaveBeenCalled();
  });

  it("marks done, reopens, moves and deletes only the asker's own reminder", async () => {
    await PATCH(json("PATCH", { done: true }), withId("r1"));
    expect(reminders.findFirst.mock.calls[0][0].where).toEqual({ id: "r1", userId: "user-1" });
    expect(reminders.updateMany.mock.calls[0][0].where).toEqual({ id: "r1", userId: "user-1" });
    // Done: nothing more to tell.
    expect(reminders.updateMany.mock.calls[0][0].data).toMatchObject({ notifyAt: null });
    expect(reminders.updateMany.mock.calls[0][0].data.doneAt).toBeInstanceOf(Date);

    // Opened again: told when its moment comes.
    await PATCH(json("PATCH", { done: false }), withId("r1"));
    expect(reminders.updateMany.mock.calls[1][0].data.doneAt).toBeNull();
    expect(reminders.updateMany.mock.calls[1][0].data.notifyAt).toBeInstanceOf(Date);

    // Snoozed: the new moment, and told again before it with the lead time it has.
    const dueAt = later(26);
    await PATCH(json("PATCH", { dueAt, hasTime: true }), withId("r1"));
    expect(reminders.updateMany.mock.calls[2][0].data).toEqual({
      dueAt: new Date(dueAt),
      hasTime: true,
      notifyAt: new Date(new Date(dueAt).getTime() - 60 * 60 * 1000),
    });

    expect((await DELETE(json("DELETE"), withId("r1"))).status).toBe(200);
    expect(reminders.deleteMany.mock.calls[0][0].where).toEqual({ id: "r1", userId: "user-1" });

    // Someone else's reminder is simply not found.
    reminders.findFirst.mockResolvedValue(null);
    reminders.deleteMany.mockResolvedValue({ count: 0 });
    expect((await PATCH(json("PATCH", { done: true }), withId("r9"))).status).toBe(404);
    expect((await DELETE(json("DELETE"), withId("r9"))).status).toBe(404);
  });

  it("refuses a change that says nothing or names no real day", async () => {
    expect((await PATCH(json("PATCH", {}), withId("r1"))).status).toBe(400);
    expect((await PATCH(json("PATCH", { dueAt: "soon" }), withId("r1"))).status).toBe(400);
    expect(reminders.updateMany).not.toHaveBeenCalled();
  });

  it("turns away visitors", async () => {
    getCurrentUser.mockResolvedValue(null);
    expect((await GET(json("GET"))).status).toBe(401);
    expect((await POST(json("POST", { text: "Call", dueAt: later(5) }))).status).toBe(401);
    expect((await PATCH(json("PATCH", { done: true }), withId("r1"))).status).toBe(401);
    expect((await DELETE(json("DELETE"), withId("r1"))).status).toBe(401);
  });
});

describe("requests in the search box", () => {
  it("are found by title or code and open in the asker's own workspace", () => {
    const [entry] = requestEntries("creative", [
      {
        id: "t1",
        title: "Spring campaign banners",
        status: "IN_REVIEW",
        companyTicketNumber: 12,
        project: { code: "WEB" },
      },
    ]);
    expect(entry.href).toBe("/creative/tickets/t1");
    expect(entry.label).toBe("Spring campaign banners");
    expect(entry.section).toBe(`Request · ${entry.keywords} · In review`);
    expect(entry.keywords).toContain("12");
    expect(requestEntries("customer", [{ id: "t2", title: "Logo" }])[0].href).toBe(
      "/customer/tickets/t2",
    );
  });
});
