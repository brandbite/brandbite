// -----------------------------------------------------------------------------
// @file: components/navigation/nav-config.tsx
// @purpose: Role-specific sidebar nav definitions. Kept separate from the
//           sidebar component so reordering / renaming / adding items is a
//           data-only change.
// @version: v1.0.0
// @status: active
// @lastUpdate: 2026-04-20
// -----------------------------------------------------------------------------

import type { ComponentType, SVGProps } from "react";
import {
  IconAiSettings,
  IconBalance,
  IconBoard,
  IconBrandGuide,
  IconCatalog,
  IconCompanies,
  IconConsultation,
  IconConsultations,
  IconContent,
  IconDashboard,
  IconFaq,
  IconFinance,
  IconMembers,
  IconMoodboards,
  IconOverview,
  IconPeople,
  IconPortfolio,
  IconServices,
  IconSettings,
  IconSupport,
  IconTokens,
  IconWithdrawals,
} from "./nav-icons";
import { IconStats, IconTools, TOOL_ICONS } from "@/components/tools/tool-icons";
import { allToolsHref, pinnedTools, toolHref, type ToolRole } from "@/lib/tools/registry";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type NavIcon = ComponentType<SVGProps<SVGSVGElement>>;

export type NavLeaf = {
  href: string;
  label: string;
  icon: NavIcon;
  /** Additional paths that should keep this item in the active state. */
  highlightOnPaths?: string[];
  /** If true, only render this item for SITE_OWNER. SITE_ADMIN + others
   *  never see it — the underlying page is expected to also enforce the
   *  guard server-side (defence in depth). */
  ownerOnly?: boolean;
};

export type NavSection = {
  label: string | null; // null = no visible section header
  items: NavLeaf[];
};

export type NavRole = "admin" | "customer" | "creative";

export type NavConfig = {
  brand: string;
  roleLabel?: string;
  homeHref: string;
  sections: NavSection[];
  /** Pinned to the bottom of the sidebar, above the account menu. */
  footerItems?: NavLeaf[];
};

// ---------------------------------------------------------------------------
// Admin — regrouped so every sidebar section makes sense read top-down
// ---------------------------------------------------------------------------

export const ADMIN_NAV: NavConfig = {
  brand: "brandbite",
  roleLabel: "Admin",
  homeHref: "/admin",
  sections: [
    {
      label: null,
      items: [
        { href: "/admin", label: "Dashboard", icon: IconDashboard },
        { href: "/admin/companies", label: "Companies", icon: IconCompanies },
        {
          href: "/admin/board",
          label: "Board",
          icon: IconBoard,
          highlightOnPaths: ["/admin/tickets"],
        },
        { href: "/admin/consultations", label: "Consultations", icon: IconConsultations },
        { href: "/admin/meetings", label: "Meetings", icon: IconConsultations },
        { href: "/admin/moodboards", label: "Moodboards", icon: IconMoodboards },
        { href: "/admin/ticket-drafts", label: "Request drafts", icon: IconContent },
      ],
    },
    {
      label: "Catalog",
      items: [
        { href: "/admin/plans", label: "Plans", icon: IconCatalog },
        // SITE_OWNER only: links a company to a plan without checkout. The
        // API in app/api/admin/plan-assignment re-checks the role
        // (canAssignCompanyPlan).
        {
          href: "/admin/plan-assignment",
          label: "Plan assignment",
          icon: IconCatalog,
          ownerOnly: true,
        },
        { href: "/admin/job-types", label: "Services", icon: IconCatalog },
        { href: "/admin/job-type-categories", label: "Categories", icon: IconCatalog },
      ],
    },
    {
      label: "Finance",
      items: [
        { href: "/admin/payout-rules", label: "Payout Rules", icon: IconFinance },
        { href: "/admin/ledger", label: "Ledger", icon: IconFinance },
        { href: "/admin/token-analytics", label: "Analytics", icon: IconFinance },
        { href: "/admin/withdrawals", label: "Withdrawals", icon: IconWithdrawals },
      ],
    },
    {
      label: "People",
      items: [
        { href: "/admin/creative-analytics", label: "Creatives", icon: IconPeople },
        { href: "/admin/time-tracking", label: "Time tracking", icon: IconPeople },
        { href: "/admin/users", label: "Users", icon: IconPeople },
        // SITE_OWNER only — hiring queue. ownerOnly hides the link from
        // SITE_ADMIN; the API in app/api/admin/talent-applications/
        // re-checks the role server-side via canManageTalentApplications.
        {
          href: "/admin/talent-applications",
          label: "Talent applications",
          icon: IconPeople,
          ownerOnly: true,
        },
      ],
    },
    {
      label: "Content",
      items: [
        { href: "/admin/landing", label: "Landing page", icon: IconContent },
        { href: "/admin/site", label: "Site chrome", icon: IconContent },
        { href: "/admin/pages", label: "Pages", icon: IconContent },
        { href: "/admin/faq", label: "FAQ", icon: IconFaq },
        { href: "/admin/support-content", label: "Support content", icon: IconFaq },
        { href: "/admin/showcase", label: "Showcase", icon: IconContent },
        { href: "/admin/blog", label: "Blog", icon: IconContent },
        { href: "/admin/news", label: "News", icon: IconContent },
        { href: "/admin/docs", label: "Docs", icon: IconContent },
        { href: "/admin/palette-ideas", label: "Palette Ideas", icon: IconContent },
        { href: "/admin/color-meanings", label: "Color Meanings", icon: IconContent },
      ],
    },
    {
      label: "System",
      items: [
        { href: "/admin/ai-settings", label: "AI Settings", icon: IconAiSettings },
        {
          href: "/admin/audit-log",
          label: "Audit Log",
          icon: IconSettings,
          ownerOnly: true,
        },
        { href: "/admin/feedback", label: "Feedback", icon: IconFaq },
        { href: "/admin/guide-votes", label: "Guide ratings", icon: IconFaq },
        { href: "/admin/contact", label: "Contact Inbox", icon: IconFaq },
        {
          href: "/admin/settings/mfa",
          label: "Two-factor",
          icon: IconSettings,
          ownerOnly: true,
        },
        { href: "/admin/profile", label: "Profile", icon: IconMembers },
        { href: "/admin/settings", label: "Settings", icon: IconSettings },
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// Tools — "All tools" plus the role's pinned tools, from the hub registry
// (lib/tools/registry.ts). Pin or unpin a tool there, not here.
// ---------------------------------------------------------------------------

function toolsSection(role: ToolRole): NavSection {
  return {
    label: "Tools",
    items: [
      { href: allToolsHref(role), label: "All tools", icon: IconTools },
      ...pinnedTools(role).map((tool) => ({
        href: toolHref(tool, role)!,
        label: tool.name,
        icon: TOOL_ICONS[tool.icon],
      })),
    ],
  };
}

// ---------------------------------------------------------------------------
// Customer — THE big fix. 10 flat items → natural sections.
// ---------------------------------------------------------------------------

export const CUSTOMER_NAV: NavConfig = {
  brand: "brandbite",
  homeHref: "/customer",
  sections: [
    {
      label: "Workspace",
      items: [
        { href: "/customer", label: "Home", icon: IconOverview },
        {
          href: "/customer/board",
          label: "Board",
          icon: IconBoard,
          highlightOnPaths: ["/customer/tickets"],
        },
        { href: "/customer/brand", label: "Brand guide", icon: IconBrandGuide },
        { href: "/customer/moodboards", label: "Moodboards", icon: IconMoodboards },
      ],
    },
    toolsSection("customer"),
    {
      label: "Billing",
      items: [
        { href: "/customer/services", label: "Services", icon: IconServices },
        { href: "/customer/tokens", label: "Tokens", icon: IconTokens },
        { href: "/customer/consultation", label: "Consultation", icon: IconConsultation },
      ],
    },
  ],
  // Profile is in the account menu, Members under Settings, the FAQ under Support.
  footerItems: [
    { href: "/customer/settings", label: "Settings", icon: IconSettings },
    { href: "/customer/support", label: "Support", icon: IconSupport },
  ],
};

// ---------------------------------------------------------------------------
// Creative
// ---------------------------------------------------------------------------

export const CREATIVE_NAV: NavConfig = {
  brand: "brandbite",
  roleLabel: "Creative",
  homeHref: "/creative",
  sections: [
    {
      label: "Workspace",
      items: [
        { href: "/creative", label: "Home", icon: IconOverview },
        {
          href: "/creative/board",
          label: "Board",
          icon: IconBoard,
          highlightOnPaths: ["/creative/tickets"],
        },
        { href: "/creative/moodboards", label: "Moodboards", icon: IconMoodboards },
        { href: "/creative/portfolio", label: "Portfolio", icon: IconPortfolio },
      ],
    },
    toolsSection("creative"),
    {
      label: "Earnings",
      items: [
        { href: "/creative/balance", label: "Balance", icon: IconBalance },
        { href: "/creative/withdrawals", label: "Withdrawals", icon: IconWithdrawals },
        { href: "/creative/stats", label: "Stats", icon: IconStats },
      ],
    },
  ],
  // Profile is in the account menu, the FAQ under Support.
  footerItems: [
    { href: "/creative/settings", label: "Settings", icon: IconSettings },
    { href: "/creative/support", label: "Support", icon: IconSupport },
  ],
};

export function getNavConfig(role: NavRole): NavConfig {
  switch (role) {
    case "admin":
      return ADMIN_NAV;
    case "customer":
      return CUSTOMER_NAV;
    case "creative":
      return CREATIVE_NAV;
  }
}
