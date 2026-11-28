// @vitest-environment node
// Personal reminders on Home: the days they can be set for, how a day reads,
// and the API that keeps each person to their own reminders.
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getCurrentUser, reminders } = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  reminders: {
    findMany: vi.fn(),
    count: vi.fn(),
    create: vi.fn(),
    updateMany: vi.fn(),
    deleteMany: vi.fn(),
  },
}));

vi.mock("@/lib/auth", () => ({ getCurrentUser: () => getCurrentUser() }));
vi.mock("@/lib/prisma", () => ({ prisma: { personalReminder: reminders } }));

import { DELETE, PATCH } from "@/app/api/reminders/[id]/route";
import { GET, POST } from "@/app/api/reminders/route";
import { requestEntries } from "@/components/dashboard/dashboard-nav";

import {
  cleanReminderText,
  dayFromInput,
  daysUntil,
  isDue,
  presetDay,
  readReminderDay,
  reminderDay,
  REMINDER_TEXT_MAX,
  REMINDERS_MAX,
  sortReminders,
} from "../personal-reminders";

// A Wednesday, mid-afternoon.
const NOW = new Date(2026, 11, 2, 15, 30);
const day = (y: number, m: number, d: number) => new Date(y, m - 1, d).toISOString();

const json = (method: string, body?: unknown) =>
  new Request("http://localhost/api/reminders", {
    method,
    headers: { "Content-Type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  }) as never;
const at = (id: string) => ({ params: Promise.resolve({ id }) });

beforeEach(() => {
  vi.clearAllMocks();
  getCurrentUser.mockResolvedValue({ id: "user-1" });
  reminders.findMany.mockResolvedValue([]);
  reminders.count.mockResolvedValue(0);
  reminders.create.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
    id: "r1",
    ...data,
  }));
  reminders.updateMany.mockResolvedValue({ count: 1 });
  reminders.deleteMany.mockResolvedValue({ count: 1 });
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("reminder days", () => {
  it("turns each choice into the start of a day", () => {
    expect(presetDay("today", NOW)).toEqual(new Date(2026, 11, 2));
    expect(presetDay("tomorrow", NOW)).toEqual(new Date(2026, 11, 3));
    expect(presetDay("threeDays", NOW)).toEqual(new Date(2026, 11, 5));
    // "Next week" is the coming Monday; on a Monday, the one after.
    expect(presetDay("nextWeek", NOW)).toEqual(new Date(2026, 11, 7));
    expect(presetDay("nextWeek", new Date(2026, 11, 7, 9))).toEqual(new Date(2026, 11, 14));
    expect(presetDay("nextWeek", new Date(2026, 11, 6, 23))).toEqual(new Date(2026, 11, 7));
  });

  it("reads a day typed into a date field", () => {
    expect(dayFromInput("2026-12-24")).toEqual(new Date(2026, 11, 24));
    expect(dayFromInput("24/12/2026")).toBeNull();
    expect(dayFromInput("")).toBeNull();
  });

  it("says a day the way a person would, and when it is due", () => {
    expect(reminderDay(day(2026, 12, 2), NOW)).toBe("Today");
    expect(reminderDay(day(2026, 12, 3), NOW)).toBe("Tomorrow");
    expect(reminderDay(day(2026, 12, 1), NOW)).toBe("Yesterday");
    expect(reminderDay(day(2026, 11, 28), NOW)).toBe("4 days ago");
    expect(reminderDay(day(2026, 12, 11), NOW)).toBe("Fri, Dec 11");
    expect(reminderDay(day(2027, 1, 4), NOW)).toBe("Mon, Jan 4, 2027");
    expect(daysUntil(day(2026, 12, 5), NOW)).toBe(3);
    expect(isDue(day(2026, 12, 2), NOW)).toBe(true);
    expect(isDue(day(2026, 11, 20), NOW)).toBe(true);
    expect(isDue(day(2026, 12, 3), NOW)).toBe(false);
  });

  it("lists the oldest day first", () => {
    const sorted = sortReminders([
      { id: "c", dueAt: day(2026, 12, 9) },
      { id: "a", dueAt: day(2026, 11, 30) },
      { id: "b", dueAt: day(2026, 12, 2) },
    ]);
    expect(sorted.map((item) => item.id)).toEqual(["a", "b", "c"]);
  });

  it("cleans the text and refuses days that make no sense", () => {
    expect(cleanReminderText("  Send   the\nlogo files ")).toBe("Send the logo files");
    expect(cleanReminderText("x".repeat(500))).toHaveLength(REMINDER_TEXT_MAX);
    expect(cleanReminderText("   ")).toBeNull();
    expect(cleanReminderText(7)).toBeNull();
    expect(readReminderDay(day(2026, 12, 9), NOW)).toEqual(new Date(2026, 11, 9));
    expect(readReminderDay(day(2026, 11, 1), NOW)).toBeNull();
    expect(readReminderDay(day(2040, 1, 1), NOW)).toBeNull();
    expect(readReminderDay("soon", NOW)).toBeNull();
    expect(readReminderDay(undefined, NOW)).toBeNull();
  });
});

describe("/api/reminders", () => {
  const soon = () => new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  it("lists only the asker's open reminders, soonest first", async () => {
    reminders.findMany.mockResolvedValue([
      { id: "r1", text: "Send files", dueAt: new Date("2026-12-02T00:00:00Z") },
    ]);
    expect(await (await GET()).json()).toEqual({
      reminders: [{ id: "r1", text: "Send files", dueAt: "2026-12-02T00:00:00.000Z" }],
    });
    expect(reminders.findMany.mock.calls[0][0]).toMatchObject({
      where: { userId: "user-1", doneAt: null },
      orderBy: { dueAt: "asc" },
    });
  });

  it("adds a reminder for the asker, cleaned", async () => {
    const dueAt = soon();
    const res = await POST(json("POST", { text: "  Call   the printer ", dueAt }));
    expect(res.status).toBe(201);
    expect(reminders.create.mock.calls[0][0].data).toEqual({
      userId: "user-1",
      text: "Call the printer",
      dueAt: new Date(dueAt),
      // A coming reminder is still to be announced.
      notifiedAt: null,
    });
  });

  it("refuses an empty note, a missing day and one too many", async () => {
    expect((await POST(json("POST", { text: " ", dueAt: soon() }))).status).toBe(400);
    expect((await POST(json("POST", { text: "Call" }))).status).toBe(400);
    reminders.count.mockResolvedValue(REMINDERS_MAX);
    expect((await POST(json("POST", { text: "Call", dueAt: soon() }))).status).toBe(409);
    expect(reminders.create).not.toHaveBeenCalled();
  });

  it("marks done, reopens, moves and deletes only the asker's own reminder", async () => {
    await PATCH(json("PATCH", { done: true }), at("r1"));
    expect(reminders.updateMany.mock.calls[0][0].where).toEqual({ id: "r1", userId: "user-1" });
    expect(reminders.updateMany.mock.calls[0][0].data.doneAt).toBeInstanceOf(Date);

    await PATCH(json("PATCH", { done: false }), at("r1"));
    expect(reminders.updateMany.mock.calls[1][0].data).toEqual({ doneAt: null });

    const dueAt = soon();
    await PATCH(json("PATCH", { dueAt }), at("r1"));
    // Moved to a coming day: its owner is told again when that day comes.
    expect(reminders.updateMany.mock.calls[2][0].data).toEqual({
      dueAt: new Date(dueAt),
      notifiedAt: null,
    });

    expect((await DELETE(json("DELETE"), at("r1"))).status).toBe(200);
    expect(reminders.deleteMany.mock.calls[0][0].where).toEqual({ id: "r1", userId: "user-1" });

    // Someone else's reminder is simply not found.
    reminders.updateMany.mockResolvedValue({ count: 0 });
    reminders.deleteMany.mockResolvedValue({ count: 0 });
    expect((await PATCH(json("PATCH", { done: true }), at("r9"))).status).toBe(404);
    expect((await DELETE(json("DELETE"), at("r9"))).status).toBe(404);
    expect((await PATCH(json("PATCH", {}), at("r1"))).status).toBe(400);
    expect((await PATCH(json("PATCH", { dueAt: "soon" }), at("r1"))).status).toBe(400);
  });

  it("turns away visitors", async () => {
    getCurrentUser.mockResolvedValue(null);
    expect((await GET()).status).toBe(401);
    expect((await POST(json("POST", { text: "Call", dueAt: soon() }))).status).toBe(401);
    expect((await PATCH(json("PATCH", { done: true }), at("r1"))).status).toBe(401);
    expect((await DELETE(json("DELETE"), at("r1"))).status).toBe(401);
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
