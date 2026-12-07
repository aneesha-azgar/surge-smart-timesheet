"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import {
  ArrowRight,
  Bell,
  CalendarClock,
  CircleCheckBig,
  ClipboardCheck,
  FileClock,
  TreePalm,
  TriangleExclamationPoint,
  type LucideIcon,
} from "lucide-react";
import type { QueueItem } from "@/lib/queries/views";
import { compareDates, formatShortDate, formatTimestamp, parseISODate } from "@/lib/domain/dates";
import { formatDays, formatHours } from "@/lib/domain/format";
import { sendReminderAction } from "@/lib/server/actions/review";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/Feedback";
import { Avatar } from "@/components/ui/Identity";
import { Segmented } from "@/components/ui/Segmented";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/Toast";
import { useManagerActions } from "./ManagerActions";

type Filter = "all" | "timesheet" | "leave" | "attention";

const KIND_META: Record<QueueItem["kind"], { icon: LucideIcon; label: string }> = {
  timesheet: { icon: ClipboardCheck, label: "Timesheet" },
  leave: { icon: TreePalm, label: "Leave request" },
  conflict: { icon: TriangleExclamationPoint, label: "Allocation conflict" },
  missing: { icon: FileClock, label: "Missing timesheet" },
};

function daysUntil(date: string, today: string): number {
  return Math.round((parseISODate(date).getTime() - parseISODate(today).getTime()) / 86_400_000);
}

export function ApprovalQueue({ limit, standalone = false }: { limit?: number; standalone?: boolean }) {
  const { data } = useManagerActions();
  const [filter, setFilter] = useState<Filter>("all");
  const counts = {
    all: data.queue.length,
    timesheet: data.queue.filter((q) => q.kind === "timesheet").length,
    leave: data.queue.filter((q) => q.kind === "leave").length,
    attention: data.queue.filter((q) => q.kind === "conflict" || q.kind === "missing").length,
  };
  const filtered = data.queue.filter((q) =>
    filter === "all" ? true : filter === "attention" ? q.kind === "conflict" || q.kind === "missing" : q.kind === filter,
  );
  const visible = limit ? filtered.slice(0, limit) : filtered;

  return (
    <Card aria-labelledby="attention-title">
      <CardHeader
        id="attention-title"
        icon={<CalendarClock className="size-4" />}
        title="Needs your attention"
        description="Reviews and planning issues for the projects you manage. Decisions stay with you."
        action={
          !standalone && (
            <Link href="/approvals" className={buttonClasses("ghost", "sm", "", { forLink: true })}>
              All approvals
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          )
        }
      />
      <div className="px-5 pt-4">
        <Segmented
          label="Filter attention items"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "All", count: counts.all },
            { value: "timesheet", label: "Timesheets", count: counts.timesheet },
            { value: "leave", label: "Leave", count: counts.leave },
            { value: "attention", label: "Planning", count: counts.attention },
          ]}
        />
      </div>
      <div className="px-5 pt-3 pb-5">
        {visible.length === 0 ? (
          <EmptyState icon={<CircleCheckBig className="size-5" />} title="Nothing waiting for you" description="New submissions and leave requests will appear here." />
        ) : (
          <ul className="divide-y divide-border">
            {visible.map((item, i) => (
              <QueueRow key={item.id} item={item} index={i} />
            ))}
          </ul>
        )}
        {limit && filtered.length > limit && (
          <Link href="/approvals" className={`${buttonClasses("outline", "md", "", { forLink: true })} mt-3 w-full`}>
            View {filtered.length - limit} more
          </Link>
        )}
      </div>
    </Card>
  );
}

function QueueRow({ item, index }: { item: QueueItem; index: number }) {
  const { data, openTimesheetReview, openLeaveReview, showAvailability } = useManagerActions();
  const [pending, startTransition] = useTransition();
  const toast = useToast();
  const meta = KIND_META[item.kind];
  const Icon = meta.icon;

  let description: React.ReactNode;
  let detail: React.ReactNode;
  let badge: React.ReactNode = null;
  let action: React.ReactNode;

  switch (item.kind) {
    case "timesheet": {
      description = `${item.weekLabel} · ${item.projectCodes.join(", ")} · ${formatHours(item.minutes)}`;
      detail = `Submitted ${formatTimestamp(item.submittedAt)}`;
      const due = compareDates(item.dueDate, data.today);
      badge = (
        <StatusBadge
          size="sm"
          tone={due < 0 ? "danger" : due === 0 ? "warning" : "neutral"}
          label={due < 0 ? `Overdue since ${formatShortDate(item.dueDate)}` : due === 0 ? "Review due today" : `Due ${formatShortDate(item.dueDate)}`}
        />
      );
      action = (
        <Button
          variant="dark"
          size="sm"
          onClick={() => openTimesheetReview(item.timesheetId)}
          aria-label={`Review ${item.employeeName}'s timesheet for ${item.weekLabel}`}
        >
          Review
        </Button>
      );
      break;
    }
    case "leave": {
      const days = daysUntil(item.startDate, data.today);
      description = `${item.typeLabel} · ${item.dateLabel} · ${formatDays(item.days)}`;
      detail = `Requested ${formatTimestamp(item.requestedAt)}`;
      badge = (
        <StatusBadge
          size="sm"
          tone={days <= 5 ? "warning" : "neutral"}
          label={days <= 0 ? "Starts today" : days === 1 ? "Starts tomorrow" : `Starts in ${days} days`}
        />
      );
      action = (
        <Button
          variant="dark"
          size="sm"
          onClick={() => openLeaveReview(item.leaveId)}
          aria-label={`Review ${item.employeeName}'s leave request`}
        >
          Review
        </Button>
      );
      break;
    }
    case "conflict":
      description = item.conflictKind === "over_allocated" ? "Allocated beyond scheduled hours" : "Leave reduces available capacity";
      detail = `${item.weekLabel} · ${item.detail}`;
      badge = <StatusBadge size="sm" tone="warning" label="Check before assigning work" />;
      action = (
        <Button variant="outline" size="sm" onClick={() => showAvailability(item.weekLabel.startsWith("Next") ? 1 : 0)}>
          View availability
        </Button>
      );
      break;
    case "missing":
      description = `Timesheet for ${item.weekLabel} not submitted`;
      detail = `Was due ${item.dueLabel}`;
      badge = <StatusBadge size="sm" tone="danger" label="Past deadline" />;
      action = (
        <Button
          variant="outline"
          size="sm"
          icon={<Bell className="size-4" aria-hidden />}
          disabled={item.reminderSentToday}
          loading={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await sendReminderAction({ employeeId: item.employeeId, weekStart: item.weekStart });
              toast.show(result.ok ? result.message : result.error, { tone: result.ok ? "success" : "error" });
            })
          }
        >
          {item.reminderSentToday ? "Reminder sent" : "Send reminder"}
        </Button>
      );
      break;
  }

  return (
    <li className="flex flex-col gap-3 py-3.5 animate-enter sm:flex-row sm:items-center" style={{ animationDelay: `${Math.min(index, 6) * 40}ms` }}>
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <div className="relative shrink-0">
          <Avatar name={item.employeeName} />
          <span className="absolute -right-1 -bottom-1 flex size-5 items-center justify-center rounded-full border-2 border-card bg-accent text-heading" aria-hidden>
            <Icon className="size-3" />
          </span>
        </div>
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-sm font-medium text-heading">{item.employeeName}</span>
            <span className="text-xs text-foreground">{meta.label}</span>
          </p>
          <p className="mt-0.5 text-sm text-foreground">{description}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{detail}</p>
        </div>
      </div>
      <div className="flex shrink-0 items-center justify-between gap-3 pl-12 sm:justify-end sm:pl-0">
        {badge}
        {action}
      </div>
    </li>
  );
}
