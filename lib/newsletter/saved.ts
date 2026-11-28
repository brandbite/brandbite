// -----------------------------------------------------------------------------
// @file: lib/newsletter/saved.ts
// @purpose: What the builder and its routes share about blocks kept for
//           reuse and about a newsletter's earlier versions: their shapes,
//           limits, and how a kept block is read back clean. Pure.
// -----------------------------------------------------------------------------

import { blockTypeInfo, cloneBlock, readNewsletter, type NewsletterBlock } from "./newsletter";

/** Blocks a company can keep for reuse. */
export const SAVED_BLOCKS_MAX = 60;
/** Versions kept by the editor itself per newsletter; older ones are dropped. */
export const VERSIONS_MAX = 40;
/**
 * Versions a person saved on purpose or gave a name, kept apart so the
 * editor's own never push them out.
 */
export const MANUAL_VERSIONS_MAX = 20;
export const VERSION_NAME_MAX = 60;
/** A regular version is written when the last one is at least this old. */
export const VERSION_EVERY_MS = 10 * 60 * 1000;

/**
 * Moments a version is kept whatever the clock says, because losing that
 * state would cost the customer: right after AI wrote into the newsletter (a
 * counted run), what they had just before going back to an earlier version,
 * and a version they saved on purpose.
 */
export const VERSION_REASONS = ["ai", "restore", "manual"] as const;
export type VersionReason = (typeof VERSION_REASONS)[number];

export function readVersionReason(value: unknown): VersionReason | null {
  return VERSION_REASONS.find((reason) => reason === value) ?? null;
}

/** What a version is called in the History list. */
export function versionLabel(reason: VersionReason | null): string {
  if (reason === "ai") return "After AI writing";
  if (reason === "restore") return "Before going back";
  if (reason === "manual") return "Saved by hand";
  return "Saved";
}

/** A name typed for a version, tidied; null when there is none. */
export function cleanVersionName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  return value.replace(/\s+/g, " ").trim().slice(0, VERSION_NAME_MAX) || null;
}

export type SavedBlock = { id: string; name: string; block: NewsletterBlock };
export type NewsletterVersionSummary = {
  id: string;
  createdAt: string;
  by: string | null;
  reason: VersionReason | null;
  name: string | null;
};

/** A kept or incoming block, cleaned the same way a whole newsletter is; null when it isn't a block. */
export function readSavedBlock(raw: unknown): NewsletterBlock | null {
  return readNewsletter({ blocks: [raw] })?.blocks[0] ?? null;
}

/** A kept block as a new block for a newsletter, with ids of its own. */
export function placeSavedBlock(saved: SavedBlock, makeId: () => string): NewsletterBlock {
  return cloneBlock(saved.block, makeId);
}

/** A name for a block being kept, from what is in it. */
export function savedBlockName(block: NewsletterBlock): string {
  const label = blockTypeInfo(block.type).label;
  const words =
    ("text" in block && block.text) ||
    ("title" in block && block.title) ||
    ("name" in block && block.name) ||
    ("label" in block && block.label) ||
    "";
  const short = words.replace(/\s+/g, " ").trim().slice(0, 40);
  return short ? `${label}: ${short}` : label;
}
