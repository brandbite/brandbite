// -----------------------------------------------------------------------------
// @file: app/api/reminders/[id]/route.ts
// @purpose: One of a person's own reminders: mark it done (or open again),
//           move it to another day (snooze), or delete it.
// -----------------------------------------------------------------------------

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse, type NextRequest } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { readReminderDay } from "@/lib/home/personal-reminders";
import { notifiedAtFor } from "@/lib/home/reminder-notifications";
import { prisma } from "@/lib/prisma";

type Context = { params: Promise<{ id: string }> };

const fail = (status: number, error: string) => NextResponse.json({ error }, { status });
const GONE = "That reminder doesn't exist any more.";

export async function PATCH(req: NextRequest, { params }: Context) {
  const user = await getCurrentUser().catch(() => null);
  if (!user) return fail(401, "Sign in to change a reminder.");
  const { id } = await params;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;

  const data: { doneAt?: Date | null; dueAt?: Date; notifiedAt?: Date | null } = {};
  if (typeof body?.done === "boolean") data.doneAt = body.done ? new Date() : null;
  if (body?.dueAt !== undefined) {
    const dueAt = readReminderDay(body.dueAt);
    if (!dueAt) return fail(400, "Choose a day for the reminder.");
    data.dueAt = dueAt;
    // Moved to a later day: its owner is told again when that day comes.
    data.notifiedAt = notifiedAtFor(dueAt);
  }
  if (!Object.keys(data).length) return fail(400, "Nothing to change.");

  try {
    // The owner is part of the condition, so nobody reaches someone else's reminder.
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
