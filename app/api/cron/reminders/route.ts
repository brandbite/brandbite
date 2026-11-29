// -----------------------------------------------------------------------------
// @file: app/api/cron/reminders/route.ts
// @purpose: Sends the personal reminders whose moment has come (bell and
//           email). Called every 15 minutes by the "reminders" schedule in
//           vercel.json, with the same secret as the other scheduled routes.
//           People with the app open don't wait for it: their bell delivers
//           their own reminders as it refreshes.
// -----------------------------------------------------------------------------

import { NextRequest, NextResponse } from "next/server";

import { sendReminderNotifications } from "@/lib/home/reminder-notifications";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isAuthorized(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = req.headers.get("authorization");
  return header === `Bearer ${secret}` || header === secret;
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    return NextResponse.json(await sendReminderNotifications());
  } catch (error) {
    console.error("[cron/reminders] failed", error);
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}
