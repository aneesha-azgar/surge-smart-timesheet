"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ArrowRight, CalendarPlus, TreePalm } from "lucide-react";
import type { LeaveView } from "@/lib/queries/views";
import { formatDateRange, formatTimestamp, parseISODate } from "@/lib/domain/dates";
import { formatDays } from "@/lib/domain/format";
import { LEAVE_PORTION_LABEL, LEAVE_TYPE_LABEL, type LeaveBalance } from "@/lib/domain/leave";
import { presentLeaveStatus } from "@/lib/domain/workflow";
import { cancelLeaveAction } from "@/lib/server/actions/leave";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { ConfirmationDialog } from "@/components/ui/Dialog";
import { EmptyState } from "@/components/ui/Feedback";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/Toast";
import { useEmployeeActions } from "./EmployeeActions";

/** Thin segmented bar: approved | pending | available, 2px surface gaps. */
function BalanceBar({ balance }: { balance: LeaveBalance }) {
  const total = Math.max(balance.entitlement, balance.approved + balance.pending);
  const parts = [
    { key: "approved", value: balance.approved, className: "bg-chart-ink" },
    { key: "pending", value: balance.pending, className: "bg-chart-plan" },
    { key: "available", value: balance.available, className: "bg-chart-track" },
  ].filter((p) => p.value > 0);
  return (
    <div className="flex h-2 w-full gap-0.5" aria-hidden>
      {parts.map((p) => (
        <span
          key={p.key}
          className={`${p.className} h-full rounded-pill transition-[flex-grow] duration-700 ease-[var(--ease-out-soft)]`}
          style={{ flexGrow: p.value / total, flexBasis: 0 }}
        />
      ))}
    </div>
  );
}

export function LeaveBalanceCard({ balances }: { balances: LeaveBalance[] }) {
  return (
    <div>
      <ul className="flex flex-col gap-3.5">
        {balances.map((b) => (
          <li key={b.type}>
            <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm">
              <span className="font-medium text-heading">{LEAVE_TYPE_LABEL[b.type]}</span>
              <span className="text-foreground">
                <span className="font-medium text-heading">{b.available}</span> of {b.entitlement} days available
              </span>
            </div>
            <BalanceBar balance={b} />
            <p className="sr-only">
              {b.approved} days approved, {b.pending} days pending, {b.available} days available.
            </p>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-foreground" aria-hidden>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-3 rounded-pill bg-chart-ink" /> Taken or booked
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-3 rounded-pill bg-chart-plan" /> Pending
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-3 rounded-pill bg-chart-track" /> Available
        </span>
      </div>
    </div>
  );
}

function DateBlock({ date }: { date: string }) {
  const d = parseISODate(date);
  return (
    <span className="flex size-11 shrink-0 flex-col items-center justify-center rounded-control border border-border bg-card text-heading" aria-hidden>
      <span className="text-[10px] font-medium uppercase leading-none tracking-wide text-foreground">
        {new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" }).format(d)}
      </span>
      <span className="mt-0.5 font-display text-base font-semibold leading-none">{d.getUTCDate()}</span>
    </span>
  );
}

export function LeaveRow({ leave, onWithdraw }: { leave: LeaveView; onWithdraw?: (leave: LeaveView) => void }) {
  const status = presentLeaveStatus(leave.status);
  return (
    <li className="flex items-center gap-3 py-2.5">
      <DateBlock date={leave.startDate} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-heading">{leave.typeLabel}</p>
        <p className="text-sm text-foreground">
          {formatDateRange(leave.startDate, leave.endDate)}
          {leave.portion !== "full" && ` · ${LEAVE_PORTION_LABEL[leave.portion]}`} · {formatDays(leave.days)}
        </p>
        {leave.status === "pending" ? (
          <p className="text-xs text-muted-foreground">Requested {formatTimestamp(leave.requestedAt)}</p>
        ) : (
          leave.decidedByName && (
            <p className="text-xs text-muted-foreground">
              {leave.status === "approved" ? "Approved" : leave.status === "rejected" ? "Declined" : "Updated"} by {leave.decidedByName}
              {leave.decisionNote && ` · “${leave.decisionNote}”`}
            </p>
          )
        )}
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <StatusBadge size="sm" tone={status.tone} label={status.label} />
        {onWithdraw && leave.status === "pending" && (
          <button type="button" onClick={() => onWithdraw(leave)} className="text-xs font-medium text-foreground underline-offset-2 hover:text-heading hover:underline">
            Withdraw
          </button>
        )}
      </div>
    </li>
  );
}

export function LeaveOverview({ standalone = false }: { standalone?: boolean }) {
  const { data, openLeave } = useEmployeeActions();
  const { leave } = data;
  const [withdrawing, setWithdrawing] = useState<LeaveView | null>(null);
  const [pending, startTransition] = useTransition();
  const toast = useToast();
  const upcoming = standalone ? leave.upcoming : leave.upcoming.slice(0, 2);

  const confirmWithdraw = () =>
    startTransition(async () => {
      if (!withdrawing) return;
      const result = await cancelLeaveAction({ leaveId: withdrawing.id });
      toast.show(result.ok ? result.message : result.error, { tone: result.ok ? "success" : "error" });
      setWithdrawing(null);
    });

  return (
    <Card aria-labelledby="leave-overview-title">
      <CardHeader
        id="leave-overview-title"
        icon={<TreePalm className="size-4" />}
        title="Leave"
        description={`Balances for ${leave.year}`}
        action={
          <Button variant="outline" size="sm" icon={<CalendarPlus className="size-4" aria-hidden />} onClick={openLeave}>
            Request leave
          </Button>
        }
      />
      <div className="px-5 pt-4 pb-5">
        <LeaveBalanceCard balances={leave.balances} />

        <h3 className="mt-6 font-sans text-xs font-medium tracking-wide text-foreground uppercase">Pending requests</h3>
        {leave.pending.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">No requests waiting for a decision.</p>
        ) : (
          <ul className="divide-y divide-border">
            {leave.pending.map((l) => (
              <LeaveRow key={l.id} leave={l} onWithdraw={setWithdrawing} />
            ))}
          </ul>
        )}

        <h3 className="mt-5 font-sans text-xs font-medium tracking-wide text-foreground uppercase">Upcoming approved leave</h3>
        {upcoming.length === 0 ? (
          <EmptyState className="py-6" icon={<TreePalm className="size-5" />} title="No leave booked" description="Approved leave appears here and on your timesheet." />
        ) : (
          <ul className="divide-y divide-border">
            {upcoming.map((l) => (
              <LeaveRow key={l.id} leave={l} />
            ))}
          </ul>
        )}

        {standalone ? (
          <>
            <h3 className="mt-5 font-sans text-xs font-medium tracking-wide text-foreground uppercase">History</h3>
            {leave.history.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">No past leave this year.</p>
            ) : (
              <ul className="divide-y divide-border">
                {leave.history.map((l) => (
                  <LeaveRow key={l.id} leave={l} />
                ))}
              </ul>
            )}
          </>
        ) : (
          <Link href="/leave" className={`${buttonClasses("ghost", "sm", "", { forLink: true })} mt-3 -ml-3`}>
            Leave history and details
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        )}
      </div>

      <ConfirmationDialog
        open={withdrawing !== null}
        onClose={() => setWithdrawing(null)}
        onConfirm={confirmWithdraw}
        loading={pending}
        title="Withdraw leave request?"
        description={
          withdrawing
            ? `${withdrawing.typeLabel} · ${formatDateRange(withdrawing.startDate, withdrawing.endDate)}. Your manager will no longer see this request.`
            : undefined
        }
        confirmLabel="Withdraw request"
        tone="danger"
      />
    </Card>
  );
}
