// -----------------------------------------------------------------------------
// @file: app/api/reminders/route.ts
// @purpose: The notes a signed-in person left for themselves: list the open
//           ones, add one (for a day, optionally with a time, a lead time for
//           its notification and a request it is about). Each person only
//           ever reaches their own.
// -----------------------------------------------------------------------------

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse, type NextRequest } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import {
  cleanReminderText,
  nextNotifyAt,
  readNotifyBefore,
  readReminderDay,
  REMINDERS_MAX,
} from "@/lib/home/personal-reminders";
import { canRemindAbout, REMINDER_SELECT, shapeReminder } from "@/lib/home/reminders.server";
import { prisma } from "@/lib/prisma";

const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

export async function GET(req: NextRequest) {
  const user = await getCurrentUser().catch(() => null);
  if (!user) return fail(401, "Sign in to see your reminders.");
  // On a request's page: only the reminders about that request.
  const ticketId = new URL(req.url).searchParams.get("ticketId");
  try {
    const rows = await prisma.personalReminder.findMany({
      where: { userId: user.id, doneAt: null, ...(ticketId ? { ticketId } : {}) },
      orderBy: { dueAt: "asc" },
      take: REMINDERS_MAX,
      select: REMINDER_SELECT,
    });
    return NextResponse.json({ reminders: rows.map(shapeReminder) });
  } catch (error) {
    console.error("[reminders] GET failed", error);
    return fail(500, "Your reminders couldn't be loaded.");
  }
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser().catch(() => null);
  if (!user) return fail(401, "Sign in to add a reminder.");
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const text = cleanReminderText(body?.text);
  if (!text) return fail(400, "Write what to remind you of.");
  const dueAt = readReminderDay(body?.dueAt);
  if (!dueAt) return fail(400, "Choose a day for the reminder.");
  const hasTime = body?.hasTime === true;
  const notifyBeforeMinutes = readNotifyBefore(body?.notifyBeforeMinutes);
  const ticketId = typeof body?.ticketId === "string" && body.ticketId ? body.ticketId : null;
  try {
    if (ticketId && !(await canRemindAbout(user, ticketId))) {
      return fail(404, "That request doesn't exist or isn't yours to open.");
    }
    const open = await prisma.personalReminder.count({ where: { userId: user.id, doneAt: null } });
    if (open >= REMINDERS_MAX) {
      return fail(409, `You have ${REMINDERS_MAX} open reminders. Mark one done to add another.`);
    }
    const row = await prisma.personalReminder.create({
      data: {
        userId: user.id,
        text,
        dueAt,
        hasTime,
        notifyBeforeMinutes,
        notifyAt: nextNotifyAt(dueAt, hasTime, notifyBeforeMinutes),
        ticketId,
      },
      select: REMINDER_SELECT,
    });
    return NextResponse.json({ reminder: shapeReminder(row) }, { status: 201 });
  } catch (error) {
    console.error("[reminders] POST failed", error);
    return fail(500, "The reminder couldn't be saved.");
  }
}
