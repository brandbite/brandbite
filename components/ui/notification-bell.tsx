// -----------------------------------------------------------------------------
// @file: components/ui/notification-bell.tsx
// @purpose: Bell icon with unread count badge and dropdown notification panel
// -----------------------------------------------------------------------------

"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useLiveRefresh } from "@/lib/hooks/use-live-refresh";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type NotificationItem = {
  id: string;
  type: string;
  title: string;
  message: string;
  ticketId: string | null;
  moodboardId?: string | null;
  read: boolean;
  createdAt: string;
  actor: { id: string; name: string | null } | null;
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

const TYPE_ICONS: Record<string, string> = {
  REVISION_SUBMITTED: "\u{1F4E4}",
  FEEDBACK_SUBMITTED: "\u{1F4AC}",
  TICKET_COMPLETED: "\u2705",
  TICKET_ASSIGNED: "\u{1F4CB}",
  TICKET_STATUS_CHANGED: "\u{1F504}",
  PIN_RESOLVED: "\u{1F4CC}",
  WITHDRAWAL_UPDATED: "\u{1F4B8}",
  CREATIVE_SCHEDULE_UPDATED: "\u{1F552}",
  MOODBOARD_SHARED: "\u{1F3A8}",
  MOODBOARD_COMMENT: "\u{1F4AC}",
  THANKS_RECEIVED: "\u{1F49C}",
  SUPPORT_GUIDE_CHANGED: "\u{1F4D8}",
  BRAND_FORM_ANSWERED: "\u{1F4DD}",
  PERSONAL_REMINDER: "\u23F0",
};

// ---------------------------------------------------------------------------
// NotificationBell
// ---------------------------------------------------------------------------

/**
 * Controls where the dropdown panel opens relative to the bell button.
 *
 * - `bottom-right` (default): panel opens DOWN + RIGHT-aligned (legacy
 *   top-bar behaviour — bell was in the top-right of the viewport).
 * - `top-right`: panel opens UP + LEFT-aligned. Used when the bell sits
 *   in the sidebar's bottom-left corner; the panel extends rightward
 *   into the viewport so it stays on-screen regardless of sidebar width
 *   or collapsed state.
 */
export type NotificationBellPlacement = "bottom-right" | "top-right";

export function NotificationBell({
  role,
  placement = "bottom-right",
}: {
  role: "customer" | "creative" | "admin";
  placement?: NotificationBellPlacement;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Poll unread count every 30s
  const fetchUnreadCount = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications?limit=0");
      const json = await res.json().catch(() => null);
      if (json && typeof json.unreadCount === "number") {
        setUnreadCount(json.unreadCount);
      }
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    fetchUnreadCount();
  }, [fetchUnreadCount]);

  // On return to the tab and every 30s while it's visible; a hidden tab
  // doesn't poll. An open panel refreshes its list too.
  useLiveRefresh(() => (open ? fetchNotificationsRef.current() : fetchUnreadCount()));

  // Fetch full list when dropdown opens
  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/notifications?limit=20");
      const json = await res.json().catch(() => null);
      if (json?.notifications) {
        setNotifications(json.notifications);
        setUnreadCount(json.unreadCount ?? 0);
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchNotificationsRef = useRef(fetchNotifications);
  useEffect(() => {
    fetchNotificationsRef.current = fetchNotifications;
  });

  const handleToggle = useCallback(() => {
    setOpen((prev) => {
      const next = !prev;
      if (next) fetchNotifications();
      return next;
    });
  }, [fetchNotifications]);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (
        panelRef.current &&
        !panelRef.current.contains(e.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  // Close on Escape key
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open]);

  // Mark single as read + navigate
  const handleClickNotification = useCallback(
    async (notif: NotificationItem) => {
      if (!notif.read) {
        fetch("/api/notifications", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: notif.id }),
        })
          .then(() => {
            setNotifications((prev) =>
              prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n)),
            );
            setUnreadCount((c) => Math.max(0, c - 1));
          })
          .catch(() => {});
      }

      // Withdrawal updates have no ticket — send creatives to their history.
      if (notif.type === "WITHDRAWAL_UPDATED" && role === "creative") {
        setOpen(false);
        router.push("/creative/withdrawals");
        return;
      }

      // A reminder the person left for themselves lives on their Home.
      if (notif.type === "PERSONAL_REMINDER" && role !== "admin") {
        setOpen(false);
        // About a request: open it. Otherwise the reminders are on Home.
        router.push(notif.ticketId ? `/${role}/tickets/${notif.ticketId}` : `/${role}`);
        return;
      }

      // Brand form answers are read on the brand guide page.
      if (notif.type === "BRAND_FORM_ANSWERED" && role === "customer") {
        setOpen(false);
        router.push("/customer/brand");
        return;
      }

      // A comment opens the board with its comments showing.
      if (notif.type === "MOODBOARD_COMMENT" && notif.moodboardId) {
        setOpen(false);
        router.push(`/${role}/moodboards/${notif.moodboardId}?comments=1`);
        return;
      }

      // A code change to a guide an admin edited: open the review queue.
      if (notif.type === "SUPPORT_GUIDE_CHANGED" && role === "admin") {
        setOpen(false);
        router.push("/admin/support-content?filter=review");
        return;
      }

      if (notif.type === "CREATIVE_SCHEDULE_UPDATED" && role === "admin") {
        setOpen(false);
        router.push("/admin/users");
        return;
      }

      if (notif.ticketId) {
        setOpen(false);
        if (role === "creative") {
          router.push(`/creative/tickets/${notif.ticketId}`);
        } else if (role === "admin") {
          router.push(`/admin/board`);
        } else {
          router.push(`/customer/tickets/${notif.ticketId}`);
        }
      }
    },
    [role, router],
  );

  // Mark all as read
  const handleMarkAllRead = useCallback(async () => {
    setMarkingAll(true);
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAllRead: true }),
      });
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch {
      // silent
    } finally {
      setMarkingAll(false);
    }
  }, []);

  return (
    <div className="relative">
      {/* Bell button */}
      <button
        ref={buttonRef}
        type="button"
        onClick={handleToggle}
        className="relative flex h-8 w-8 items-center justify-center rounded-lg text-[var(--bb-text-secondary)] transition-colors hover:bg-[var(--bb-bg-card)] hover:text-[var(--bb-secondary)] max-md:h-10 max-md:w-10"
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ""}`}
        aria-expanded={open}
        aria-haspopup="true"
      >
        {/* Bell SVG */}
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>

        {/* Unread badge */}
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--bb-primary)] px-1 text-[9px] font-bold text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown panel */}
      {open && (
        <div
          ref={panelRef}
          role="menu"
          className={[
            "absolute z-50 w-80 rounded-xl border border-[var(--bb-border)] bg-[var(--bb-bg-page)] shadow-lg",
            placement === "top-right"
              ? // Opens UP + aligned to the LEFT edge of the bell so the
                // panel extends rightward into the viewport (used in the
                // fixed sidebar).
                "bottom-full left-0 mb-2"
              : // Legacy behaviour: opens DOWN + RIGHT-aligned.
                "top-full right-0 mt-2",
          ].join(" ")}
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[var(--bb-border-subtle)] px-4 py-3">
            <span className="text-xs font-semibold text-[var(--bb-secondary)]">Notifications</span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                disabled={markingAll}
                className="text-[10px] font-medium text-[var(--bb-primary)] hover:underline disabled:opacity-50"
              >
                {markingAll ? "Marking..." : "Mark all as read"}
              </button>
            )}
          </div>

          {/* Notification list */}
          <div className="max-h-80 overflow-y-auto">
            {loading && notifications.length === 0 && (
              <div role="status" aria-live="polite" className="px-4 py-8 text-center">
                <p className="text-xs text-[var(--bb-text-tertiary)]">Loading...</p>
              </div>
            )}

            {!loading && notifications.length === 0 && (
              <div className="px-4 py-8 text-center">
                <p className="text-sm text-[var(--bb-text-tertiary)]">You&apos;re all caught up!</p>
                <p className="mt-0.5 text-[10px] text-[var(--bb-text-muted)]">
                  No notifications yet
                </p>
              </div>
            )}

            {notifications.map((notif) => (
              <button
                key={notif.id}
                type="button"
                role="menuitem"
                onClick={() => handleClickNotification(notif)}
                className={`flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors hover:bg-[var(--bb-bg-card)] ${
                  !notif.read ? "bg-[var(--bb-primary)]/[0.03]" : ""
                }`}
              >
                {/* Icon */}
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--bb-bg-card)] text-sm">
                  {TYPE_ICONS[notif.type] ?? "\u{1F514}"}
                </span>

                {/* Content */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p
                      className={`truncate text-[11px] ${!notif.read ? "font-semibold text-[var(--bb-secondary)]" : "font-medium text-[var(--bb-text-secondary)]"}`}
                    >
                      {notif.title}
                    </p>
                    {!notif.read && (
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--bb-primary)]" />
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-[10px] text-[var(--bb-text-tertiary)]">
                    {notif.message}
                  </p>
                  <p className="mt-0.5 text-[9px] text-[var(--bb-text-muted)]">
                    {relativeTime(notif.createdAt)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
