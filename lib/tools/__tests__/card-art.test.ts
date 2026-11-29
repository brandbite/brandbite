// @vitest-environment node
// The "All tools" page: every tool a role can see has its picture and color,
// the default order follows the design, and favorites only ever hold tools
// that exist.
import { existsSync } from "node:fs";
import { join } from "node:path";

import { beforeEach, describe, expect, it, vi } from "vitest";

const getCurrentUser = vi.fn();
const findUnique = vi.fn();
const update = vi.fn();

vi.mock("@/lib/auth", () => ({ getCurrentUser: () => getCurrentUser() }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    userAccount: {
      findUnique: (...args: unknown[]) => findUnique(...args),
      update: (...args: unknown[]) => update(...args),
    },
  },
}));

import { GET, PUT } from "@/app/api/tools/favorites/route";

import {
  cardArtById,
  EXTRA_CARD_COLORS,
  RECOMMENDED_TOOL_IDS,
  sortTools,
  TOOL_CARD_COLORS,
  TOOL_CARD_DARK_ART,
  toolCardArt,
} from "../card-art";
import { HUB_TOOLS, toolsForRole } from "../registry";

const put = (body: unknown) =>
  PUT(
    new Request("http://localhost/api/tools/favorites", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }) as never,
  );

beforeEach(() => {
  vi.clearAllMocks();
  getCurrentUser.mockResolvedValue({ id: "user-1" });
  findUnique.mockResolvedValue({ favoriteToolIds: [] });
  update.mockResolvedValue({});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("tool card pictures", () => {
  it("exist, with a color, for every tool a role can see", () => {
    const visible = new Set([...toolsForRole("customer"), ...toolsForRole("creative")]);
    for (const tool of visible) {
      const art = toolCardArt(tool);
      expect(art, tool.id).not.toBeNull();
      expect(art!.background, tool.id).toMatch(/^#[0-9A-F]{6}$/);
      expect(art!.backgroundDark, tool.id).toMatch(/^#[0-9A-F]{6}$/);
      expect(existsSync(join(process.cwd(), "public", art!.src!)), art!.src!).toBe(true);
      if (art!.srcDark) {
        expect(existsSync(join(process.cwd(), "public", art!.srcDark)), art!.srcDark).toBe(true);
      }
    }
  });

  it("are only listed for tools in the registry", () => {
    const ids = new Set(HUB_TOOLS.map((tool) => tool.id));
    for (const id of [...Object.keys(TOOL_CARD_COLORS), ...RECOMMENDED_TOOL_IDS]) {
      expect(ids.has(id), id).toBe(true);
    }
    // The extra cards (Portfolio, the AI Tools page) are not tools, and must not shadow one.
    for (const id of Object.keys(EXTRA_CARD_COLORS)) expect(ids.has(id), id).toBe(false);
  });

  it("exist for every card that has colors, in both themes where one was drawn", () => {
    const withColors = [...Object.keys(TOOL_CARD_COLORS), ...Object.keys(EXTRA_CARD_COLORS)];
    for (const id of withColors) {
      const art = cardArtById(id)!;
      expect(existsSync(join(process.cwd(), "public", art.src!)), art.src!).toBe(true);
      if (art.srcDark) {
        expect(existsSync(join(process.cwd(), "public", art.srcDark)), art.srcDark).toBe(true);
      }
    }
    for (const id of TOOL_CARD_DARK_ART) expect(withColors, id).toContain(id);
  });
});

describe("sortTools", () => {
  const tools = toolsForRole("customer");

  it("puts the recommended tools first, in the design's order, and keeps the rest as listed", () => {
    const sorted = sortTools(tools, "recommended").map((tool) => tool.id);
    expect(sorted.slice(0, RECOMMENDED_TOOL_IDS.length)).toEqual(RECOMMENDED_TOOL_IDS);
    const rest = tools.map((tool) => tool.id).filter((id) => !RECOMMENDED_TOOL_IDS.includes(id));
    expect(sorted.slice(RECOMMENDED_TOOL_IDS.length)).toEqual(rest);
    expect(sorted).toHaveLength(tools.length);
  });

  it("sorts by name, and by what was opened last", () => {
    const names = sortTools(tools, "name").map((tool) => tool.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "en")));
    const recent = sortTools(tools, "recent", ["qr-code", "templates"]).map((tool) => tool.id);
    expect(recent.slice(0, 2)).toEqual(["qr-code", "templates"]);
  });

  it("keeps tools that aren't built yet at the end", () => {
    const soon = { ...tools[0], id: "soon-tool", name: "AAA", status: "soon" as const };
    for (const sort of ["recommended", "name", "recent"] as const) {
      expect(sortTools([soon, ...tools], sort).at(-1)!.id, sort).toBe("soon-tool");
    }
  });
});

describe("/api/tools/favorites", () => {
  it("answers with the person's favorites, leaving out tools that no longer exist", async () => {
    findUnique.mockResolvedValue({ favoriteToolIds: ["qr-code", "gone-tool"] });
    expect(await (await GET()).json()).toEqual({ ids: ["qr-code"] });
    expect(findUnique.mock.calls[0][0].where).toEqual({ id: "user-1" });
  });

  it("stores only known tools, once each, on the asker's own account", async () => {
    const res = await put({ ids: ["qr-code", "qr-code", "nope", 5, "templates"] });
    expect(await res.json()).toEqual({ ids: ["qr-code", "templates"] });
    expect(update).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { favoriteToolIds: ["qr-code", "templates"] },
    });
  });

  it("turns away visitors and requests without a list", async () => {
    expect((await put({ ids: "qr-code" })).status).toBe(400);
    expect((await put(null)).status).toBe(400);
    getCurrentUser.mockResolvedValue(null);
    expect((await GET()).status).toBe(401);
    expect((await put({ ids: [] })).status).toBe(401);
    expect(update).not.toHaveBeenCalled();
  });
});
