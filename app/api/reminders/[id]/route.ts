// -----------------------------------------------------------------------------
// @file: app/api/reminders/[id]/route.ts
// @purpose: One of a person's own reminders: mark it done (or open again),
//           move it to another moment (snooze), or delete it.
// -----------------------------------------------------------------------------

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse, type NextRequest } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { nextNotifyAt, readReminderDay } from "@/lib/home/personal-reminders";
import { prisma } from "@/lib/prisma";

type Context = { params: Promise<{ id: string }> };

const fail = (status: number, error: string) => NextResponse.json({ error }, { status });
const GONE = "That reminder doesn't exist any more.";

export async function PATCH(req: NextRequest, { params }: Context) {
  const user = await getCurrentUser().catch(() => null);
  if (!user) return fail(401, "Sign in to change a reminder.");
  const { id } = await params;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;

  try {
    // Its owner is part of every condition, so nobody reaches someone else's reminder.
    const mine = await prisma.personalReminder.findFirst({
      where: { id, userId: user.id },
      select: { dueAt: true, hasTime: true, notifyBeforeMinutes: true },
    });
    if (!mine) return fail(404, GONE);

    const data: {
      doneAt?: Date | null;
      dueAt?: Date;
      hasTime?: boolean;
      notifyAt?: Date | null;
    } = {};
    if (body?.dueAt !== undefined) {
      const dueAt = readReminderDay(body.dueAt);
      if (!dueAt) return fail(400, "Choose a day for the reminder.");
      const hasTime = typeof body.hasTime === "boolean" ? body.hasTime : mine.hasTime;
      data.dueAt = dueAt;
      data.hasTime = hasTime;
      // Moved: its owner is told again when the new moment comes.
      data.notifyAt = nextNotifyAt(dueAt, hasTime, mine.notifyBeforeMinutes);
    }
    if (typeof body?.done === "boolean") {
      data.doneAt = body.done ? new Date() : null;
      if (body.done) data.notifyAt = null;
      else if (data.dueAt === undefined) {
        // Opened again: told when its moment comes, if that is still ahead.
        data.notifyAt = nextNotifyAt(mine.dueAt, mine.hasTime, mine.notifyBeforeMinutes);
      }
    }
    if (!Object.keys(data).length) return fail(400, "Nothing to change.");

    const changed = await prisma.personalReminder.updateMany({
      where: { id, userId: user.id },
      data,
    });
    if (!changed.count) return fail(404, GONE);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[reminders] PATCH failed", error);
    return fail(500, "The reminder couldn't be changed.");
  }
}

export async function DELETE(_req: NextRequest, { params }: Context) {
  const user = await getCurrentUser().catch(() => null);
  if (!user) return fail(401, "Sign in to delete a reminder.");
  const { id } = await params;
  try {
    const gone = await prisma.personalReminder.deleteMany({ where: { id, userId: user.id } });
    if (!gone.count) return fail(404, GONE);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[reminders] DELETE failed", error);
    return fail(500, "The reminder couldn't be deleted.");
  }
}
