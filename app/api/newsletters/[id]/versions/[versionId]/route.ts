// -----------------------------------------------------------------------------
// @file: app/api/newsletters/[id]/versions/[versionId]/route.ts
// @purpose: One earlier version of a kept newsletter: read it as the
//           document it was (for the editor to put back), give it a name, or
//           delete it. The newsletter must belong to the asker's company.
// -----------------------------------------------------------------------------

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse, type NextRequest } from "next/server";

import { readNewsletter } from "@/lib/newsletter/newsletter";
import { cleanVersionName } from "@/lib/newsletter/saved";
import { dropExtraVersions, fail, newsletterOwner } from "@/lib/newsletter/store.server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; versionId: string }> },
) {
  const owner = await newsletterOwner();
  if ("response" in owner) return owner.response;
  const { id, versionId } = await params;
  try {
    const row = await prisma.newsletterVersion.findFirst({
      where: { id: versionId, newsletterId: id, newsletter: { companyId: owner.companyId } },
      select: { data: true },
    });
    const data = row ? readNewsletter(row.data) : null;
    if (!data) return fail(404, "That version doesn't exist any more.");
    return NextResponse.json({ data });
  } catch (error) {
    console.error("[newsletters/versions] GET one failed", error);
    return fail(500, "That version couldn't be opened.");
  }
}

const GONE = "That version doesn't exist any more.";

/** Names a version (an empty name takes the name away). A named version is kept like one saved by hand. */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; versionId: string }> },
) {
  const owner = await newsletterOwner();
  if ("response" in owner) return owner.response;
  const { id, versionId } = await params;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (typeof body?.name !== "string") return fail(400, "Give the version a name.");
  const name = cleanVersionName(body.name);
  try {
    const changed = await prisma.newsletterVersion.updateMany({
      where: { id: versionId, newsletterId: id, newsletter: { companyId: owner.companyId } },
      data: { name },
    });
    if (!changed.count) return fail(404, GONE);
    if (name) await dropExtraVersions(id, true);
    return NextResponse.json({ name });
  } catch (error) {
    console.error("[newsletters/versions] PATCH failed", error);
    return fail(500, "The version couldn't be renamed.");
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; versionId: string }> },
) {
  const owner = await newsletterOwner();
  if ("response" in owner) return owner.response;
  const { id, versionId } = await params;
  try {
    const gone = await prisma.newsletterVersion.deleteMany({
      where: { id: versionId, newsletterId: id, newsletter: { companyId: owner.companyId } },
    });
    if (!gone.count) return fail(404, GONE);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[newsletters/versions] DELETE failed", error);
    return fail(500, "The version couldn't be deleted.");
  }
}
