// -----------------------------------------------------------------------------
// @file: lib/tools/card-art.ts
// @purpose: The picture and background color each hub tool's card shows on
//           the "All tools" page, and the order tools come in by default.
//           Colors follow the owner's card color guide (2026-11-28): a flat
//           pastel behind the picture, fixed per tool, never reassigned when
//           the list is sorted or filtered. Pictures are made by
//           scripts/make-tool-card-art.mjs into public/tools/cards.
// -----------------------------------------------------------------------------

import type { HubTool, ToolCategory } from "./registry";

const PEACH = "#FFF1E9";
const LAVENDER = "#F1EDFC";
const SAGE = "#EDF6F1";
const CREAM = "#FAF3E7";

/** Tool id → the pastel behind its picture. A tool without an entry shows its icon instead. */
export const TOOL_CARD_COLORS: Record<string, string> = {
  "brand-guide": PEACH,
  "color-studio": SAGE,
  "brand-kit": PEACH,
  "brand-playlist": LAVENDER,
  "gradient-generator": LAVENDER,
  "qr-code": PEACH,
  "type-scale": LAVENDER,
  "logo-pack": PEACH,
  "email-signature": PEACH,
  "ai-tools": LAVENDER,
  moodboards: SAGE,
  "size-guide": CREAM,
  templates: LAVENDER,
  "mockup-studio": LAVENDER,
  "social-resizer": PEACH,
  "image-converter": LAVENDER,
  "brand-voice-copy": LAVENDER,
  "newsletter-builder": LAVENDER,
  "post-preview": PEACH,
  "present-with-mockup": LAVENDER,
  "brief-generator": CREAM,
  "cost-calculator": CREAM,
};

/** The card picture of a tool, or null when it has none yet. */
export function toolCardArt(tool: HubTool): { src: string; background: string } | null {
  const background = TOOL_CARD_COLORS[tool.id];
  return background ? { src: `/tools/cards/${tool.id}.webp`, background } : null;
}

/** The small category label on a card: its background and text color. */
export const CATEGORY_CHIP: Record<ToolCategory, { background: string; color: string }> = {
  brand: { background: "#FFE9DD", color: "#B5400F" },
  create: { background: "#EAE3FB", color: "#5B3FB3" },
  requests: { background: "#E2F1E8", color: "#1F6B47" },
  plan: { background: "#F5E9D3", color: "#7A5412" },
};

/** The tools shown first under "Recommended", in this order; the rest follow in the registry's order. */
export const RECOMMENDED_TOOL_IDS = [
  "brand-guide",
  "newsletter-builder",
  "social-resizer",
  "color-studio",
  "mockup-studio",
  "image-converter",
  "ai-tools",
  "logo-pack",
  "brand-voice-copy",
];

export type ToolSort = "recommended" | "name" | "recent";

/** A role's tools in the chosen order. Tools that aren't built yet always come last. */
export function sortTools(tools: HubTool[], sort: ToolSort, recentIds: string[] = []): HubTool[] {
  const rank = (ids: string[], id: string) => {
    const at = ids.indexOf(id);
    return at === -1 ? ids.length : at;
  };
  const ordered = tools.map((tool, index) => ({ tool, index }));
  ordered.sort((a, b) => {
    const built = Number(a.tool.status !== "live") - Number(b.tool.status !== "live");
    if (built) return built;
    if (sort === "name") return a.tool.name.localeCompare(b.tool.name, "en");
    const ids = sort === "recent" ? recentIds : RECOMMENDED_TOOL_IDS;
    return rank(ids, a.tool.id) - rank(ids, b.tool.id) || a.index - b.index;
  });
  return ordered.map((entry) => entry.tool);
}
