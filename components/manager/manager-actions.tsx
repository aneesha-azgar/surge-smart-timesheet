"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { ManagerWorkspace } from "@/lib/queries/views";
import { useDialogState } from "@/components/ui/dialog";
import { LeaveReviewDialog } from "./leave-review-dialog";
import { TimesheetReviewDialog } from "./timesheet-review-dialog";

interface ManagerActions {
  data: ManagerWorkspace;
  openTimesheetReview: (timesheetId: string) => void;
  openLeaveReview: (leaveId: string) => void;
  /** Index into data.availability (0 = this week, 1 = next week). */
  availabilityWeek: number;
  showAvailability: (weekIndex: number) => void;
  setAvailabilityWeek: (weekIndex: number) => void;
}

const Context = createContext<ManagerActions | null>(null);

export function useManagerActions(): ManagerActions {
  const ctx = useContext(Context);
  if (!ctx) throw new Error("useManagerActions must be used inside <ManagerActionsProvider>");
  return ctx;
}

export function ManagerActionsProvider({ data, children }: { data: ManagerWorkspace; children: ReactNode }) {
  const timesheet = useDialogState<string>();
  const leave = useDialogState<string>();
  const [availabilityWeek, setAvailabilityWeek] = useState(0);
  const router = useRouter();
  const { show: showTimesheet } = timesheet;
  const { show: showLeave } = leave;

  const value = useMemo<ManagerActions>(
    () => ({
      data,
      openTimesheetReview: showTimesheet,
      openLeaveReview: showLeave,
      availabilityWeek,
      setAvailabilityWeek,
      showAvailability: (weekIndex: number) => {
        setAvailabilityWeek(weekIndex);
        const target = document.getElementById("team-availability");
        if (target) {
          target.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
          target.focus({ preventScroll: true });
        } else {
          router.push("/team");
        }
      },
    }),
    [data, showTimesheet, showLeave, availabilityWeek, router],
  );

  // Look the payload up in fresh data so the dialog never shows stale numbers.
  const timesheetReview = data.timesheetReviews.find((r) => r.timesheetId === timesheet.payload) ?? null;
  const leaveReview = data.leaveReviews.find((r) => r.leaveId === leave.payload) ?? null;

  return (
    <Context value={value}>
      {children}
      <TimesheetReviewDialog
        key={`ts-${timesheet.nonce}`}
        open={timesheet.open && timesheetReview !== null}
        onClose={timesheet.hide}
        review={timesheetReview}
        hrFinalReview={data.hrFinalReview}
      />
      <LeaveReviewDialog key={`lv-${leave.nonce}`} open={leave.open && leaveReview !== null} onClose={leave.hide} review={leaveReview} />
    </Context>
  );
}
