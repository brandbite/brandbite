// -----------------------------------------------------------------------------
// @file: components/tools/all-tools.tsx
// @purpose: The "All tools" page for customers and creatives ("Your creative
//           toolbox"): every hub tool the role can see as a card with its
//           picture, with search, category filters, favorites (kept on the
//           account), recently opened tools (kept in this browser), sorting,
//           a grid or list view and pages. Built tools are links; the next
//           ones in line show as "Soon" without a link.
// -----------------------------------------------------------------------------

"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";

import { IconSearch } from "@/components/admin/v2/icons";
import { TOOL_ICONS } from "@/components/tools/tool-icons";
import { useToolAccessStatus } from "@/components/tools/tool-ui";
import { CATEGORY_CHIP, sortTools, toolCardArt, type ToolSort } from "@/lib/tools/card-art";
import {
  TOOL_CATEGORIES,
  toolHref,
  toolsForRole,
  type HubTool,
  type ToolCategory,
  type ToolRole,
} from "@/lib/tools/registry";

type Filter = "all" | ToolCategory;
type View = "grid" | "list";

const PER_PAGE = 9;
const RECENT_MAX = 4;
const ACCENT = "#FF6328";

const FOCUS =
  "focus-visible:ring-2 focus-visible:ring-[var(--av2-accent)] focus-visible:ring-offset-2 focus-visible:outline-none";
const CARD =
  "rounded-2xl border border-[var(--av2-border)] bg-[var(--av2-surface)] transition-[border-color,box-shadow] duration-200";
const CARD_HOVER =
  "hover:border-[#FFB899] hover:shadow-[0_6px_20px_rgba(37,37,37,0.04)] dark:hover:border-[#C27555]";
/** A tool card's text area in the dark theme, from the owner's card guide. */
const TOOL_CARD_DARK = "dark:bg-[#222329]";
// Orange words and their soft fill, readable on the light and on the dark surface.
const ORANGE_TEXT = "text-[#D9480F] dark:text-[#FF8A5C]";
const ORANGE_FILL = "bg-[#FFF1E9] dark:bg-[#3A2418]";
const ORANGE_HOVER = "hover:bg-[#FFF1E9] dark:hover:bg-[#3A2418]";
const PILL =
  "inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium whitespace-nowrap";

const COPY: Record<ToolRole, { lead: string; bannerTitle: string; bannerText: string }> = {
  customer: {
    lead: "Everything you need to build, create and grow your brand.",
    bannerTitle: "Made for your brand. Ready when you are.",
    bannerText: "Create faster with tools that work with your brand guide.",
  },
  creative: {
    lead: "Everything you need to prepare, check and present your work.",
    bannerTitle: "Made for the work. Ready when you are.",
    bannerText: "Prepare, check and present designs without leaving brandbite.",
  },
};

const stroke = (d: string, size = 18) => (
  <svg
    aria-hidden
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="shrink-0"
  >
    <path d={d} />
  </svg>
);
const ARROW = "M5 12h14M13 6l6 6-6 6";
const CLOCK = "M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z";
const GRID = "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z";
const LIST = "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01";
const STAR = "M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8L3.5 9.7l5.9-.9z";

function Star({ filled, size = 18 }: { filled: boolean; size?: number }) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? ACCENT : "none"}
      stroke={filled ? ACCENT : "currentColor"}
      strokeWidth="1.8"
      strokeLinejoin="round"
      className="shrink-0"
    >
      <path d={STAR} />
    </svg>
  );
}

function matches(tool: HubTool, query: string): boolean {
  if (!query) return true;
  return `${tool.name} ${tool.description}`.toLowerCase().includes(query);
}

const categoryLabel = (id: ToolCategory) =>
  TOOL_CATEGORIES.find((category) => category.id === id)?.label ?? id;

function ToolChips({ tool, showPlan }: { tool: HubTool; showPlan: boolean }) {
  const chip = CATEGORY_CHIP[tool.category];
  const quiet =
    "rounded-full border border-[var(--av2-border)] px-2 py-0.5 text-xs leading-4 font-medium text-[var(--av2-text-2)]";
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      <span
        className="rounded-full px-2 py-0.5 text-xs leading-4 font-semibold"
        style={{ background: chip.background, color: chip.color }}
      >
        {categoryLabel(tool.category).replace(" and budget", "")}
      </span>
      {/* A tool that isn't built yet only says so; how it will be paid for can still change. */}
      {tool.status !== "live" ? (
        <span className={quiet}>Soon</span>
      ) : (
        <>
          {/* Said only to people who don't have a plan; with one, the tool is simply theirs. */}
          {tool.access === "pro" && showPlan ? (
            <span
              className="rounded-full px-2 py-0.5 text-xs leading-4 font-semibold"
              style={{
                background: CATEGORY_CHIP.create.background,
                color: CATEGORY_CHIP.create.color,
              }}
            >
              Plan
            </span>
          ) : null}
          {tool.access === "tokens" ? <span className={quiet}>Uses tokens</span> : null}
        </>
      )}
    </span>
  );
}

/** The picture area of a card: the tool's artwork on its own pastel, or its icon when it has none. */
function ToolArt({ tool, className }: { tool: HubTool; className: string }) {
  const art = toolCardArt(tool);
  const Icon = TOOL_ICONS[tool.icon];
  return (
    <span
      aria-hidden
      className={`relative block overflow-hidden rounded-[10px] bg-[var(--art)] dark:bg-[var(--art-dark)] ${className}`}
      style={
        {
          "--art": art?.background ?? "var(--av2-bg)",
          "--art-dark": art?.backgroundDark ?? "var(--av2-bg)",
        } as CSSProperties
      }
    >
      {art ? (
        <>
          <Image
            src={art.src}
            alt=""
            fill
            sizes="(min-width: 1280px) 360px, (min-width: 640px) 50vw, 100vw"
            className={`object-contain p-3 ${art.srcDark ? "dark:hidden" : ""}`}
          />
          {/* Drawn for the dark tone; the picture above takes its place in the light theme. */}
          {art.srcDark ? (
            <Image
              src={art.srcDark}
              alt=""
              fill
              sizes="(min-width: 1280px) 360px, (min-width: 640px) 50vw, 100vw"
              className="hidden object-contain p-3 dark:block"
            />
          ) : null}
        </>
      ) : (
        <span className="absolute inset-0 grid place-items-center text-[var(--av2-text-2)]">
          <Icon width={32} height={32} />
        </span>
      )}
    </span>
  );
}

function ToolCard({
  tool,
  role,
  view,
  showPlan,
  favorite,
  onFavorite,
  onOpen,
}: {
  tool: HubTool;
  role: ToolRole;
  view: View;
  /** The viewer has no plan, so tools that come with one say "Plan". */
  showPlan: boolean;
  favorite: boolean;
  onFavorite: () => void;
  onOpen: () => void;
}) {
  const href = toolHref(tool, role);
  const openLabel = tool.inRequest ? "Go to requests" : "Open tool";
  const star = (
    <button
      type="button"
      aria-pressed={favorite}
      aria-label={favorite ? `Remove ${tool.name} from favorites` : `Add ${tool.name} to favorites`}
      title={favorite ? "Remove from favorites" : "Add to favorites"}
      onClick={onFavorite}
      className={`relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--av2-surface)] text-[var(--av2-text-2)] hover:text-[var(--av2-text)] dark:bg-[#222329] ${FOCUS}`}
    >
      <Star filled={favorite} />
    </button>
  );
  const open = href ? (
    // The link is stretched over the whole card, so the card opens the tool wherever it is clicked.
    <Link
      href={href}
      onClick={onOpen}
      aria-label={`${openLabel}: ${tool.name}`}
      className={`inline-flex items-center gap-1.5 rounded-md text-sm font-semibold after:absolute after:inset-0 after:rounded-2xl ${ORANGE_TEXT} ${FOCUS}`}
    >
      {openLabel}
      {stroke(ARROW, 16)}
    </Link>
  ) : null;

  if (view === "list") {
    return (
      <li
        className={`relative flex items-center gap-4 p-3 pr-4 ${CARD} ${TOOL_CARD_DARK} ${href ? CARD_HOVER : ""}`}
      >
        <ToolArt tool={tool} className="h-[72px] w-[108px] shrink-0 max-[479px]:hidden" />
        <span className="min-w-0 flex-1">
          <ToolChips tool={tool} showPlan={showPlan} />
          <span className="mt-1 block text-base leading-6 font-semibold">{tool.name}</span>
          <span className="block text-sm leading-[22px] text-[var(--av2-text-2)]">
            {tool.description}
          </span>
        </span>
        <span className="shrink-0 max-[639px]:hidden">{open}</span>
        {/* On phones the row itself is the link. */}
        <span className="sr-only min-[640px]:hidden">{open}</span>
        {star}
      </li>
    );
  }

  return (
    <li className={`relative flex flex-col ${CARD} ${TOOL_CARD_DARK} ${href ? CARD_HOVER : ""}`}>
      <div className="relative m-3 mb-0">
        <ToolArt tool={tool} className="aspect-[5/2] w-full" />
        <span className="absolute -top-1.5 -right-1.5">{star}</span>
      </div>
      <div className="flex flex-1 flex-col px-6 pt-4 pb-6">
        <ToolChips tool={tool} showPlan={showPlan} />
        <h3 className="mt-2 text-lg leading-[26px] font-semibold">{tool.name}</h3>
        <p className="mt-1 flex-1 text-sm leading-[22px] text-[var(--av2-text-2)]">
          {tool.description}
        </p>
        {open ? <p className="mt-3">{open}</p> : null}
      </div>
    </li>
  );
}

/** Reads a list of tool ids kept in this browser; empty when there is none or storage is off. */
function readIds(key: string): string[] {
  try {
    const value = JSON.parse(window.localStorage.getItem(key) ?? "[]");
    return Array.isArray(value) ? value.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function AllTools({ role }: { role: ToolRole }) {
  const tools = useMemo(() => toolsForRole(role), [role]);
  const copy = COPY[role];
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sort, setSort] = useState<ToolSort>("recommended");
  const [view, setView] = useState<View>("grid");
  const searchRef = useRef<HTMLInputElement>(null);
  // Nothing is said about plans until it is known whether the viewer has one.
  const { access, ready } = useToolAccessStatus();
  const showPlan = ready && !access.pro;

  // ---- Favorites: on the account, so they follow the person across devices ----
  const [favorites, setFavorites] = useState<string[]>([]);
  const [favoriteError, setFavoriteError] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    fetch("/api/tools/favorites", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((body: { ids?: string[] } | null) => {
        if (live && body?.ids) setFavorites(body.ids);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  const toggleFavorite = (id: string) => {
    const before = favorites;
    const next = before.includes(id) ? before.filter((item) => item !== id) : [...before, id];
    setFavorites(next);
    setFavoriteError(null);
    fetch("/api/tools/favorites", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: next }),
    })
      .then((res) => {
        if (!res.ok) throw new Error();
      })
      .catch(() => {
        // The star goes back to what the account still holds.
        setFavorites(before);
        setFavoriteError("Your favorites couldn't be saved. Check your connection and try again.");
      });
  };

  // ---- Recently opened and the chosen view: kept in this browser ----
  const recentKey = `bb-tools-recent-${role}`;
  const [recent, setRecent] = useState<string[]>([]);
  useEffect(() => {
    // Read after the first draw, so the server's page and the browser's match.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRecent(readIds(recentKey));
    try {
      if (window.localStorage.getItem("bb-tools-view") === "list") setView("list");
    } catch {
      // Storage switched off: the grid stays.
    }
  }, [recentKey]);
  const noteOpened = (id: string) => {
    const next = [id, ...recent.filter((item) => item !== id)].slice(0, RECENT_MAX);
    setRecent(next);
    try {
      window.localStorage.setItem(recentKey, JSON.stringify(next));
    } catch {
      // Storage switched off: nothing is remembered.
    }
  };
  const chooseView = (next: View) => {
    setView(next);
    try {
      window.localStorage.setItem("bb-tools-view", next);
    } catch {
      // Storage switched off: the choice lasts for this visit.
    }
  };

  // "/" puts the cursor in the search box, unless something is being typed already.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable;
      if (event.key !== "/" || typing || event.ctrlKey || event.metaKey || event.altKey) return;
      event.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const needle = query.trim().toLowerCase();
  const counts = useMemo(() => {
    const byCategory = new Map<ToolCategory, number>();
    for (const tool of tools)
      byCategory.set(tool.category, (byCategory.get(tool.category) ?? 0) + 1);
    return byCategory;
  }, [tools]);
  const shown = useMemo(
    () =>
      sortTools(
        tools.filter(
          (tool) =>
            (filter === "all" || tool.category === filter) &&
            (!favoritesOnly || favorites.includes(tool.id)) &&
            matches(tool, needle),
        ),
        sort,
        recent,
      ),
    [tools, filter, favoritesOnly, favorites, needle, sort, recent],
  );

  // The page belongs to the filters it was chosen under: a change starts again from the first page.
  const filterKey = JSON.stringify([needle, filter, favoritesOnly, sort]);
  const [paging, setPaging] = useState({ key: filterKey, page: 1 });
  const pageCount = Math.max(1, Math.ceil(shown.length / PER_PAGE));
  const page = Math.min(paging.key === filterKey ? paging.page : 1, pageCount);
  const setPage = (next: number) => setPaging({ key: filterKey, page: next });
  const start = (page - 1) * PER_PAGE;
  const visible = shown.slice(start, start + PER_PAGE);

  const recentTools = recent
    .map((id) => tools.find((tool) => tool.id === id))
    .filter((tool): tool is HubTool => !!tool && !!toolHref(tool, role));
  const presenting = tools.find((tool) => tool.id === "present-with-mockup");
  const boardHref = presenting ? toolHref(presenting, role) : null;
  const heading =
    favoritesOnly && filter === "all"
      ? "My favorites"
      : filter === "all"
        ? "All tools"
        : categoryLabel(filter);

  const chip = (active: boolean) =>
    `${PILL} ${FOCUS} ${
      active
        ? "border-[var(--av2-text)] bg-[var(--av2-text)] text-[var(--av2-surface)]"
        : "border-[var(--av2-border)] bg-[var(--av2-surface)] hover:border-[var(--av2-text-2)]"
    }`;
  const count = (active: boolean) =>
    `rounded-full px-2 py-0.5 text-xs leading-4 font-semibold ${
      active ? "bg-white/20" : "bg-[var(--av2-bg)] text-[var(--av2-text-2)]"
    }`;

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[32px] leading-10 font-bold tracking-[-0.02em] max-[639px]:text-[26px] max-[639px]:leading-8">
            Your creative toolbox
          </h1>
          <p className="mt-1 text-base leading-6 text-[var(--av2-text-2)]">{copy.lead}</p>
        </div>
        <button
          type="button"
          aria-pressed={favoritesOnly}
          onClick={() => setFavoritesOnly((on) => !on)}
          className={`inline-flex h-11 items-center gap-2 rounded-lg border px-4 text-sm font-semibold ${ORANGE_TEXT} ${FOCUS} ${
            favoritesOnly ? ORANGE_FILL : `bg-[var(--av2-surface)] ${ORANGE_HOVER}`
          }`}
          style={{ borderColor: ACCENT }}
        >
          <Star filled={favoritesOnly} />
          My favorites
          {favorites.length ? (
            <span className="rounded-full bg-[#FFE9DD] px-2 py-0.5 text-xs leading-4 text-[#B5400F]">
              {favorites.length}
            </span>
          ) : null}
        </button>
      </div>

      <div className="relative mt-6 flex min-h-[136px] items-center gap-5 rounded-2xl bg-[#EFEAFB] py-6 pr-6 pl-7 text-[#252525] max-[639px]:min-h-0 max-[639px]:px-5">
        <svg
          aria-hidden
          width="40"
          height="40"
          viewBox="0 0 40 40"
          fill="none"
          stroke={ACCENT}
          strokeWidth="2"
          strokeLinejoin="round"
          className="shrink-0 max-[639px]:hidden"
        >
          <path d="M15 8c1.2 6.5 3.5 8.8 10 10-6.5 1.2-8.8 3.5-10 10-1.2-6.500-3.5-8.800-10-10 6.500-1.200 8.800-3.500 10-10z" />
          <path d="M30 4c.6 3.200 1.800 4.400 5 5-3.200.6-4.400 1.800-5 5-.6-3.200-1.800-4.400-5-5 3.200-.6 4.400-1.800 5-5z" />
        </svg>
        <div className="min-w-0 flex-1 min-[900px]:pr-[200px]">
          <p className="text-[22px] leading-7 font-semibold tracking-[-0.01em] max-[639px]:text-lg max-[639px]:leading-6">
            {copy.bannerTitle}
          </p>
          <p className="mt-1 text-base leading-6 text-[#4B4660] max-[639px]:text-sm max-[639px]:leading-[22px]">
            {copy.bannerText}
          </p>
        </div>
        {/* The toolbox unicorn stands on the banner's lower edge and rises above its top. */}
        <Image
          src="/tools/cards/toolbox-unicorn.webp"
          alt=""
          width={547}
          height={520}
          priority
          className="pointer-events-none absolute right-6 bottom-0 h-[160px] w-auto max-[899px]:hidden"
        />
      </div>

      <label
        className={`mt-6 flex h-12 items-center gap-3 rounded-xl border border-[var(--av2-border)] bg-[var(--av2-surface)] px-4 focus-within:ring-2 focus-within:ring-[var(--av2-accent)]`}
      >
        <IconSearch width={20} height={20} className="shrink-0 text-[var(--av2-text-2)]" />
        <span className="sr-only">Search tools</span>
        <input
          ref={searchRef}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={`Search all ${tools.length} tools…`}
          className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-[var(--av2-text-2)]"
        />
        <kbd
          aria-hidden
          className="rounded-md border border-[var(--av2-border)] px-2 py-0.5 font-sans text-xs text-[var(--av2-text-2)] max-[639px]:hidden"
        >
          /
        </kbd>
      </label>

      <div
        role="group"
        aria-label="Filter tools by category"
        className="mt-5 flex gap-2 overflow-x-auto pb-1"
      >
        <button
          type="button"
          aria-pressed={filter === "all"}
          onClick={() => setFilter("all")}
          className={chip(filter === "all")}
        >
          All tools <span className={count(filter === "all")}>{tools.length}</span>
        </button>
        {TOOL_CATEGORIES.filter((category) => counts.has(category.id)).map((category) => (
          <button
            key={category.id}
            type="button"
            aria-pressed={filter === category.id}
            onClick={() => setFilter(category.id)}
            className={chip(filter === category.id)}
          >
            {category.label.replace(" and ", " & ")}
            <span className={count(filter === category.id)}>{counts.get(category.id)}</span>
          </button>
        ))}
      </div>

      {recentTools.length ? (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="mr-2 inline-flex items-center gap-2 text-sm font-medium">
            {stroke(CLOCK)}
            Recently opened
          </span>
          {recentTools.map((tool) => (
            <Link
              key={tool.id}
              href={toolHref(tool, role)!}
              onClick={() => noteOpened(tool.id)}
              className={`inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--av2-border)] bg-[var(--av2-surface)] px-3 text-sm font-medium hover:border-[#FFB899] ${FOCUS}`}
            >
              <span className="text-[var(--av2-text-2)]">{stroke(CLOCK, 16)}</span>
              {tool.name}
            </Link>
          ))}
        </div>
      ) : null}

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-baseline gap-3 text-2xl leading-8 font-bold tracking-[-0.01em]">
          {heading}
          <span className="text-sm leading-5 font-normal text-[var(--av2-text-2)]">
            {shown.length} {shown.length === 1 ? "tool" : "tools"}
          </span>
        </h2>
        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor="tools-sort">
            Sort tools
          </label>
          <select
            id="tools-sort"
            value={sort}
            onChange={(event) => setSort(event.target.value as ToolSort)}
            className={`h-10 rounded-lg border border-[var(--av2-border)] bg-[var(--av2-surface)] px-3 text-sm font-medium ${FOCUS}`}
          >
            <option value="recommended">Recommended</option>
            <option value="name">Name, A to Z</option>
            <option value="recent">Recently opened</option>
          </select>
          <div role="group" aria-label="View" className="flex gap-1">
            {(
              [
                ["grid", "Grid view", GRID],
                ["list", "List view", LIST],
              ] as const
            ).map(([id, label, icon]) => (
              <button
                key={id}
                type="button"
                aria-label={label}
                title={label}
                aria-pressed={view === id}
                onClick={() => chooseView(id)}
                className={`grid h-10 w-10 place-items-center rounded-lg border ${FOCUS} ${
                  view === id
                    ? "border-[var(--av2-text)] bg-[var(--av2-text)] text-[var(--av2-surface)]"
                    : "border-[var(--av2-border)] bg-[var(--av2-surface)] hover:border-[var(--av2-text-2)]"
                }`}
              >
                {stroke(icon)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <p role="alert" className="mt-2 text-sm font-medium text-[#B42318] empty:hidden">
        {favoriteError ?? ""}
      </p>

      {visible.length === 0 ? (
        <div className={`mt-4 px-6 py-12 text-center ${CARD} ${TOOL_CARD_DARK}`}>
          <p className="text-lg leading-[26px] font-semibold">
            {favoritesOnly && !needle && filter === "all"
              ? "No favorites yet"
              : "No tool matches that"}
          </p>
          <p className="mt-1 text-sm leading-[22px] text-[var(--av2-text-2)]">
            {favoritesOnly && !needle && filter === "all"
              ? "Press the star on a tool to keep it here."
              : "Try a different word, or clear the search and filters to see every tool."}
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setFilter("all");
              setFavoritesOnly(false);
            }}
            className={`mt-4 ${PILL} border-[var(--av2-border)] bg-[var(--av2-surface)] hover:border-[var(--av2-text-2)] ${FOCUS}`}
          >
            Show all tools
          </button>
        </div>
      ) : (
        <ul
          className={
            view === "grid" ? "mt-4 grid gap-6 sm:grid-cols-2 xl:grid-cols-3" : "mt-4 grid gap-3"
          }
        >
          {visible.map((tool) => (
            <ToolCard
              key={tool.id}
              tool={tool}
              role={role}
              view={view}
              showPlan={showPlan}
              favorite={favorites.includes(tool.id)}
              onFavorite={() => toggleFavorite(tool.id)}
              onOpen={() => noteOpened(tool.id)}
            />
          ))}
        </ul>
      )}

      {shown.length > 0 ? (
        <nav
          aria-label="Pages of tools"
          className={`mt-6 flex flex-wrap items-center justify-between gap-3 px-5 py-3 ${CARD} ${TOOL_CARD_DARK}`}
        >
          <p className="text-sm leading-5">
            Showing {start + 1}–{start + visible.length} of {shown.length}{" "}
            {shown.length === 1 ? "tool" : "tools"}
          </p>
          {pageCount > 1 ? (
            <div className="flex items-center gap-2">
              {page > 1 ? (
                <button
                  type="button"
                  onClick={() => setPage(page - 1)}
                  className={`inline-flex h-9 items-center rounded-lg border border-[var(--av2-border)] px-3 text-sm font-medium hover:border-[var(--av2-text-2)] ${FOCUS}`}
                >
                  Previous
                </button>
              ) : null}
              {Array.from({ length: pageCount }, (_, index) => index + 1).map((number) => (
                <button
                  key={number}
                  type="button"
                  aria-label={`Page ${number}`}
                  aria-current={number === page ? "page" : undefined}
                  onClick={() => setPage(number)}
                  className={`grid h-9 w-9 place-items-center rounded-lg border text-sm font-semibold ${FOCUS} ${
                    number === page
                      ? "border-transparent text-white"
                      : "border-[var(--av2-border)] hover:border-[var(--av2-text-2)]"
                  }`}
                  style={number === page ? { background: "#D9480F" } : undefined}
                >
                  {number}
                </button>
              ))}
              {page < pageCount ? (
                <button
                  type="button"
                  onClick={() => setPage(page + 1)}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--av2-border)] px-3 text-sm font-medium hover:border-[var(--av2-text-2)] ${FOCUS}`}
                >
                  Next
                  {stroke(ARROW, 16)}
                </button>
              ) : null}
            </div>
          ) : null}
        </nav>
      ) : null}

      {boardHref ? (
        <div
          className={`mt-6 flex flex-wrap items-center gap-4 px-5 py-4 ${CARD} ${TOOL_CARD_DARK}`}
        >
          <span
            aria-hidden
            className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#FFF1E9]"
            style={{ color: "#D9480F" }}
          >
            {stroke(
              "M7 3h10a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM9 8h6M9 12h6M9 16h3",
              22,
            )}
          </span>
          <span className="min-w-[200px] flex-1">
            <span className="block text-base leading-6 font-semibold">Working on a request?</span>
            <span className="block text-sm leading-[22px] text-[var(--av2-text-2)]">
              Present with mockup is available inside your request files.
            </span>
          </span>
          <Link
            href={boardHref}
            className={`inline-flex h-10 items-center gap-2 rounded-lg border px-4 text-sm font-semibold ${ORANGE_TEXT} ${ORANGE_HOVER} ${FOCUS}`}
            style={{ borderColor: ACCENT }}
          >
            Go to board
            {stroke(ARROW, 16)}
          </Link>
        </div>
      ) : null}
    </>
  );
}
