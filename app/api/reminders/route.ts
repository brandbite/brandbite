// -----------------------------------------------------------------------------
// @file: app/api/reminders/route.ts
// @purpose: The notes a signed-in person left for themselves on Home: list
//           the open ones, add one. Each person only ever reaches their own.
// -----------------------------------------------------------------------------

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse, type NextRequest } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import {
  cleanReminderText,
  readReminderDay,
  REMINDERS_MAX,
  type PersonalReminder,
} from "@/lib/home/personal-reminders";
import { notifiedAtFor } from "@/lib/home/reminder-notifications";
import { prisma } from "@/lib/prisma";

const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

const shape = (row: { id: string; text: string; dueAt: Date }): PersonalReminder => ({
  id: row.id,
  text: row.text,
  dueAt: row.dueAt.toISOString(),
});

export async function GET() {
  const user = await getCurrentUser().catch(() => null);
  if (!user) return fail(401, "Sign in to see your reminders.");
  try {
    const rows = await prisma.personalReminder.findMany({
      where: { userId: user.id, doneAt: null },
      orderBy: { dueAt: "asc" },
      take: REMINDERS_MAX,
      select: { id: true, text: true, dueAt: true },
    });
    return NextResponse.json({ reminders: rows.map(shape) });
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
  try {
    const open = await prisma.personalReminder.count({ where: { userId: user.id, doneAt: null } });
    if (open >= REMINDERS_MAX) {
      return fail(409, `You have ${REMINDERS_MAX} open reminders. Mark one done to add another.`);
    }
    const row = await prisma.personalReminder.create({
      data: { userId: user.id, text, dueAt, notifiedAt: notifiedAtFor(dueAt) },
      select: { id: true, text: true, dueAt: true },
    });
    return NextResponse.json({ reminder: shape(row) }, { status: 201 });
  } catch (error) {
    console.error("[reminders] POST failed", error);
    return fail(500, "The reminder couldn't be saved.");
  }
}
