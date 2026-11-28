// -----------------------------------------------------------------------------
// @file: app/api/newsletters/[id]/versions/route.ts
// @purpose: The earlier versions of one kept newsletter, newest first: when
//           each was written and by whom. The newsletter must belong to the
//           asker's company.
// -----------------------------------------------------------------------------

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse, type NextRequest } from "next/server";

import {
  cleanVersionName,
  readVersionReason,
  MANUAL_VERSIONS_MAX,
  VERSIONS_MAX,
  type NewsletterVersionSummary,
} from "@/lib/newsletter/saved";
import {
  fail,
  incomingNewsletter,
  keepVersion,
  newsletterOwner,
} from "@/lib/newsletter/store.server";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const owner = await newsletterOwner();
  if ("response" in owner) return owner.response;
  const { id } = await params;
  try {
    const rows = await prisma.newsletterVersion.findMany({
      where: { newsletterId: id, newsletter: { companyId: owner.companyId } },
      orderBy: { createdAt: "desc" },
      take: VERSIONS_MAX + MANUAL_VERSIONS_MAX,
      select: {
        id: true,
        createdAt: true,
        reason: true,
        name: true,
        createdBy: { select: { name: true } },
      },
    });
    const versions: NewsletterVersionSummary[] = rows.map((row) => ({
      id: row.id,
      createdAt: row.createdAt.toISOString(),
      by: row.createdBy?.name ?? null,
      reason: readVersionReason(row.reason),
      name: row.name,
    }));
    return NextResponse.json({ versions });
  } catch (error) {
    console.error("[newsletters/versions] GET failed", error);
    return fail(500, "The earlier versions couldn't be loaded.");
  }
}

/**
 * Keeps the state the editor has right now as a version, whatever the clock
 * says. The editor asks for this just before it goes back to an earlier
 * version, so what the customer had is never the price of looking back, and
 * when someone saves a version on purpose (which can carry a name).
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const owner = await newsletterOwner();
  if ("response" in owner) return owner.response;
  const { id } = await params;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const data = incomingNewsletter(body?.data);
  if ("error" in data) return fail(400, data.error);
  try {
    const found = await prisma.newsletter.findFirst({
      where: { id, companyId: owner.companyId },
      select: { id: true },
    });
    if (!found) return fail(404, "That newsletter doesn't exist any more.");
    const reason = readVersionReason(body?.reason) ?? "restore";
    const kept = await keepVersion(id, data, owner.userId, reason, cleanVersionName(body?.name));
    if (!kept) return fail(500, "Your current version couldn't be kept.");
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    console.error("[newsletters/versions] POST failed", error);
    return fail(500, "Your current version couldn't be kept.");
  }
}
