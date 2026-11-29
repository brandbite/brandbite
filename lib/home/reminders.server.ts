// -----------------------------------------------------------------------------
// @file: lib/home/reminders.server.ts
// @purpose: What the reminder routes share: how a stored reminder is read for
//           the page (with the request it is about), and whether a person may
//           attach a reminder to a request (only one they can open: their
//           company's for a customer, one assigned to them for a creative).
// -----------------------------------------------------------------------------

import { prisma } from "@/lib/prisma";
import { buildTicketCode } from "@/lib/ticket-code";

import type { PersonalReminder } from "./personal-reminders";

export const REMINDER_SELECT = {
  id: true,
  text: true,
  dueAt: true,
  hasTime: true,
  notifyBeforeMinutes: true,
  ticket: {
    select: {
      id: true,
      title: true,
      companyTicketNumber: true,
      project: { select: { code: true } },
    },
  },
} as const;

type ReminderRow = {
  id: string;
  text: string;
  dueAt: Date;
  hasTime: boolean;
  notifyBeforeMinutes: number;
  ticket: {
    id: string;
    title: string;
    companyTicketNumber: number | null;
    project: { code: string | null } | null;
  } | null;
};

export function shapeReminder(row: ReminderRow): PersonalReminder {
  return {
    id: row.id,
    text: row.text,
    dueAt: row.dueAt.toISOString(),
    hasTime: row.hasTime,
    notifyBeforeMinutes: row.notifyBeforeMinutes,
    ticket: row.ticket
      ? {
          id: row.ticket.id,
          title: row.ticket.title,
          code: buildTicketCode({
            projectCode: row.ticket.project?.code,
            companyTicketNumber: row.ticket.companyTicketNumber,
            ticketId: row.ticket.id,
          }),
        }
      : null,
  };
}

/** Whether this person can open the request, and so may hang a reminder on it. */
export async function canRemindAbout(
  user: { id: string; role: string; activeCompanyId?: string | null },
  ticketId: string,
): Promise<boolean> {
  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    select: { companyId: true, creativeId: true },
  });
  if (!ticket) return false;
  if (user.role === "CUSTOMER") {
    return !!user.activeCompanyId && ticket.companyId === user.activeCompanyId;
  }
  if (user.role === "DESIGNER") return ticket.creativeId === user.id;
  return false;
}
