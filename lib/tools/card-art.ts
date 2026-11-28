// -----------------------------------------------------------------------------
// @file: lib/tools/card-art.ts
// @purpose: The picture and background color each hub tool's card shows on
//           the "All tools" page, and the order tools come in by default.
//           Colors follow the owner's card color guides (2026-11-28, dark
//           tones 2026-11-29): a flat tone behind the picture, fixed per
//           tool, never reassigned when the list is sorted or filtered. The
//           pictures are shown as they are: no filter, no glow. Three tools
//           have a second picture drawn for the dark theme. Pictures are made by
//           scripts/make-tool-card-art.mjs into public/tools/cards.
// -----------------------------------------------------------------------------

import type { HubTool, ToolCategory } from "./registry";

/** A color family: the flat tone behind a picture in the light theme and in the dark one. */
type CardColor = { light: string; dark: string };

const PEACH: CardColor = { light: "#FFF1E9", dark: "#352923" };
const LAVENDER: CardColor = { light: "#F1EDFC", dark: "#2E2940" };
const SAGE: CardColor = { light: "#EDF6F1", dark: "#233630" };
const CREAM: CardColor = { light: "#FAF3E7", dark: "#363125" };

/**
 * Tool id → the color family behind its picture. The family is fixed per
 * tool; the theme only changes its tone. A tool without an entry shows its
 * icon instead.
 */
export const TOOL_CARD_COLORS: Record<string, CardColor> = {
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

/**
 * Tools with a picture of their own for the dark theme, where the light one
 * has dark parts that vanish on the dark tone (the owner's set, 2026-11-29).
 * Every other tool shows the same picture in both themes.
 */
export const TOOL_CARD_DARK_ART = new Set(["brand-playlist", "mockup-studio", "image-converter"]);

/**
 * The card picture of a tool with its two background tones, or null when it
 * has none yet. `srcDark` is set only for tools with a dark-theme picture.
 */
export function toolCardArt(
  tool: HubTool,
): { src: string; srcDark: string | null; background: string; backgroundDark: string } | null {
  const color = TOOL_CARD_COLORS[tool.id];
  if (!color) return null;
  return {
    src: `/tools/cards/${tool.id}.webp`,
    srcDark: TOOL_CARD_DARK_ART.has(tool.id) ? `/tools/cards/${tool.id}-dark.webp` : null,
    background: color.light,
    backgroundDark: color.dark,
  };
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
