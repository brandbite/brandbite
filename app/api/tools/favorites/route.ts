// -----------------------------------------------------------------------------
// @file: app/api/tools/favorites/route.ts
// @purpose: The hub tools a signed-in person starred on the "All tools" page.
//           Kept on their account, so favorites follow them across devices.
//           Only ids of tools in the registry are ever stored.
// -----------------------------------------------------------------------------

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse, type NextRequest } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { HUB_TOOLS } from "@/lib/tools/registry";

const KNOWN = new Set(HUB_TOOLS.map((tool) => tool.id));

const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

export async function GET() {
  const user = await getCurrentUser().catch(() => null);
  if (!user) return fail(401, "Sign in to see your favorites.");
  try {
    const row = await prisma.userAccount.findUnique({
      where: { id: user.id },
      select: { favoriteToolIds: true },
    });
    // A tool that left the registry is quietly left out.
    return NextResponse.json({ ids: (row?.favoriteToolIds ?? []).filter((id) => KNOWN.has(id)) });
  } catch (error) {
    console.error("[tools/favorites] GET failed", error);
    return fail(500, "Your favorites couldn't be loaded.");
  }
}

/** Replaces the whole list: the page sends what it shows after a star is switched. */
export async function PUT(req: NextRequest) {
  const user = await getCurrentUser().catch(() => null);
  if (!user) return fail(401, "Sign in to keep favorites.");
  const body = (await req.json().catch(() => null)) as { ids?: unknown } | null;
  if (!Array.isArray(body?.ids)) return fail(400, "Send the list of favorite tools.");
  const ids = [
    ...new Set(body.ids.filter((id): id is string => typeof id === "string" && KNOWN.has(id))),
  ];
  try {
    await prisma.userAccount.update({ where: { id: user.id }, data: { favoriteToolIds: ids } });
    return NextResponse.json({ ids });
  } catch (error) {
    console.error("[tools/favorites] PUT failed", error);
    return fail(500, "Your favorites couldn't be saved.");
  }
}
