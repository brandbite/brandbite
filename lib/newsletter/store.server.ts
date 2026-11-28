// -----------------------------------------------------------------------------
// @file: lib/newsletter/store.server.ts
// @purpose: Shared by the routes that keep newsletters for a company: who may
//           use them (a signed-in customer whose company is on a plan) and
//           how a stored row and an incoming document are read.
// -----------------------------------------------------------------------------

import "server-only";

import { NextResponse } from "next/server";

import { getToolAccess } from "@/lib/tools/entitlement.server";

import { prisma } from "@/lib/prisma";

import { NEWSLETTER_MAX_BYTES, readNewsletter, type NewsletterData } from "./newsletter";
import { MANUAL_VERSIONS_MAX, VERSION_EVERY_MS, VERSIONS_MAX, type VersionReason } from "./saved";

export const UNTITLED = "Untitled newsletter";

export const fail = (status: number, error: string, extra: Record<string, unknown> = {}) =>
  NextResponse.json({ error, ...extra }, { status });

/** The company and user behind a request, or the response that turns it away. */
export async function newsletterOwner(): Promise<
  { companyId: string; userId: string } | { response: NextResponse }
> {
  const access = await getToolAccess().catch(() => null);
  if (!access?.userId) return { response: fail(401, "Sign in to keep newsletters.") };
  if (!access.entitlement.pro || !access.companyId) {
    return { response: fail(403, "Keeping newsletters is included with a brandbite plan.") };
  }
  return { companyId: access.companyId, userId: access.userId };
}

/** An incoming document, cleaned; or why it can't be stored. */
export function incomingNewsletter(raw: unknown): NewsletterData | { error: string } {
  const data = readNewsletter(raw);
  if (!data) return { error: "That isn't a newsletter." };
  if (JSON.stringify(data).length > NEWSLETTER_MAX_BYTES) {
    return { error: "This newsletter is too large to keep. Remove some blocks." };
  }
  return data;
}

export const cleanName = (value: unknown, fallback: string) =>
  (typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, 120) : "") || fallback;

export type NewsletterSummary = {
  id: string;
  name: string;
  subject: string;
  isTemplate: boolean;
  updatedAt: string;
};

export function summarize(row: {
  id: string;
  name: string;
  data: unknown;
  isTemplate: boolean;
  updatedAt: Date;
}): NewsletterSummary {
  return {
    id: row.id,
    name: row.name,
    subject: readNewsletter(row.data)?.subject ?? "",
    isTemplate: row.isTemplate,
    updatedAt: row.updatedAt.toISOString(),
  };
}

/**
 * Keeps a newsletter's state as a version to return to, and drops the oldest
 * beyond the limit. A regular version (no reason) is skipped when one was
 * kept in the last few minutes; one with a reason is always kept. Never
 * throws, so it can't fail the save it is part of; answers whether the
 * version was written.
 */
export async function keepVersion(
  newsletterId: string,
  data: unknown,
  userId: string,
  reason: VersionReason | null = null,
  name: string | null = null,
): Promise<boolean> {
  try {
    if (!reason) {
      const latest = await prisma.newsletterVersion.findFirst({
        where: { newsletterId },
        orderBy: { createdAt: "desc" },
        select: { createdAt: true },
      });
      if (latest && Date.now() - latest.createdAt.getTime() < VERSION_EVERY_MS) return false;
    }
    const clean = readNewsletter(data);
    if (!clean) return false;
    await prisma.newsletterVersion.create({
      data: {
        newsletterId,
        data: clean,
        createdById: userId,
        reason,
        name: reason === "manual" ? name : null,
      },
    });
    await dropExtraVersions(newsletterId, reason === "manual");
    return true;
  } catch (error) {
    console.error("[newsletters] keeping a version failed", error);
    return false;
  }
}

/**
 * Drops a newsletter's oldest versions beyond the limit. Versions a person
 * saved by hand or gave a name (`keptByPerson`) are counted on their own, so
 * the ones the editor keeps by itself never push them out.
 */
export async function dropExtraVersions(
  newsletterId: string,
  keptByPerson: boolean,
): Promise<void> {
  const extra = await prisma.newsletterVersion.findMany({
    where: keptByPerson
      ? { newsletterId, OR: [{ reason: "manual" }, { name: { not: null } }] }
      : { newsletterId, name: null, OR: [{ reason: null }, { reason: { not: "manual" } }] },
    orderBy: { createdAt: "desc" },
    skip: keptByPerson ? MANUAL_VERSIONS_MAX : VERSIONS_MAX,
    select: { id: true },
  });
  if (extra.length) {
    await prisma.newsletterVersion.deleteMany({ where: { id: { in: extra.map((v) => v.id) } } });
  }
}
