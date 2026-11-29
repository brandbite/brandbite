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
  // Approved tools that are not open yet: their cards are ready for the day they are.
  "image-comments": LAVENDER,
  "version-compare": LAVENDER,
  "delivery-package": CREAM,
  "animation-preview": LAVENDER,
};

/**
 * Cards that are not hub tools but share their look: Portfolio on the
 * creative Home and the five tools inside the AI Tools page (owner's second
 * set, 2026-11-29).
 */
export const EXTRA_CARD_COLORS: Record<string, CardColor> = {
  portfolio: PEACH,
  "ai-image-generation": LAVENDER,
  "ai-copy": PEACH,
  "ai-background-removal": SAGE,
  "ai-design-suggestions": LAVENDER,
  "ai-upscale": LAVENDER,
};

/**
 * Tools with a picture of their own for the dark theme, where the light one
 * has dark parts that vanish on the dark tone (the owner's set, 2026-11-29).
 * Every other tool shows the same picture in both themes.
 */
export const TOOL_CARD_DARK_ART = new Set([
  "brand-playlist",
  "mockup-studio",
  "image-converter",
  "version-compare",
  "ai-upscale",
]);

/** A picture for a card and the two tones behind it. Without `src` only the tone is used. */
export type CardArt = {
  src: string | null;
  /** Set only where a picture was drawn for the dark theme. */
  srcDark: string | null;
  background: string;
  backgroundDark: string;
};

/** The card picture of a tool (or of one of the extra cards) by its id, or null when it has none. */
export function cardArtById(id: string): CardArt | null {
  const color = TOOL_CARD_COLORS[id] ?? EXTRA_CARD_COLORS[id];
  if (!color) return null;
  return {
    src: `/tools/cards/${id}.webp`,
    srcDark: TOOL_CARD_DARK_ART.has(id) ? `/tools/cards/${id}-dark.webp` : null,
    background: color.light,
    backgroundDark: color.dark,
  };
}

/** The card picture of a tool, or null when it has none yet. */
export function toolCardArt(tool: HubTool): CardArt | null {
  return cardArtById(tool.id);
}

/** "All tools" as a card: the toolbox unicorn on lavender. */
export const ALL_TOOLS_CARD_ART: CardArt = {
  src: "/tools/cards/toolbox-unicorn.webp",
  srcDark: null,
  background: LAVENDER.light,
  backgroundDark: LAVENDER.dark,
};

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
