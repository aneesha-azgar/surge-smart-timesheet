import { describe, expect, it } from "vitest";
import {
  applyProjectReview,
  canTransitionLeave,
  createSubmission,
  deriveStatusFromReviews,
  isTimesheetEditable,
  presentTimesheetStatus,
  WorkflowError,
} from "../lib/domain/workflow";
import type { WeeklyTimesheet } from "../lib/domain/types";

const draft: WeeklyTimesheet = {
  id: "ts-1",
  employeeId: "emp-1",
  weekStart: "2026-11-23",
  status: "draft",
  submittedAt: null,
  employeeNote: "",
  projectReviews: [],
};

describe("timesheet workflow", () => {
  it("creates one pending review per project on submission", () => {
    const submitted = createSubmission(draft, ["a", "b", "a"], "2026-11-27T17:00", "");
    expect(submitted.status).toBe("submitted");
    expect(submitted.projectReviews.map((r) => r.projectId)).toEqual(["a", "b"]);
    expect(submitted.projectReviews.every((r) => r.status === "pending")).toBe(true);
    expect(isTimesheetEditable(submitted.status)).toBe(false);
  });

  it("refuses to submit an empty week or submit twice", () => {
    expect(() => createSubmission(draft, [], "t", "")).toThrow(WorkflowError);
    const submitted = createSubmission(draft, ["a"], "t", "");
    expect(() => createSubmission(submitted, ["a"], "t", "")).toThrow(WorkflowError);
  });

  it("is approved only when every project review is approved", () => {
    let ts = createSubmission(draft, ["a", "b"], "t", "");
    ts = applyProjectReview(ts, { projectId: "a", decision: "approved", reviewerId: "m1", note: "", decidedAt: "t" });
    expect(ts.status).toBe("submitted");
    ts = applyProjectReview(ts, { projectId: "b", decision: "approved", reviewerId: "m2", note: "", decidedAt: "t" });
    expect(ts.status).toBe("approved");
  });

  it("moves to changes_requested, which is editable and resubmittable", () => {
    let ts = createSubmission(draft, ["a", "b"], "t", "");
    ts = applyProjectReview(ts, { projectId: "a", decision: "approved", reviewerId: "m1", note: "", decidedAt: "t" });
    ts = applyProjectReview(ts, {
      projectId: "b",
      decision: "changes_requested",
      reviewerId: "m2",
      note: "Split Thursday's entry by task",
      decidedAt: "t",
    });
    expect(ts.status).toBe("changes_requested");
    expect(isTimesheetEditable(ts.status)).toBe(true);
    const again = createSubmission(ts, ["a", "b"], "t2", "");
    expect(again.projectReviews.every((r) => r.status === "pending")).toBe(true);
  });

  it("requires a note when requesting changes and blocks double reviews", () => {
    const ts = createSubmission(draft, ["a"], "t", "");
    expect(() =>
      applyProjectReview(ts, { projectId: "a", decision: "changes_requested", reviewerId: "m", note: "", decidedAt: "t" }),
    ).toThrow(/explain/i);
    const done = applyProjectReview(ts, { projectId: "a", decision: "approved", reviewerId: "m", note: "", decidedAt: "t" });
    expect(() =>
      applyProjectReview(done, { projectId: "a", decision: "approved", reviewerId: "m", note: "", decidedAt: "t" }),
    ).toThrow(WorkflowError);
  });

  it("labels HR final review as pending when the flag is on", () => {
    const approved = { status: "approved" as const, projectReviews: [] };
    const withHr = presentTimesheetStatus(approved, { hrFinalReview: true, submissionDeadline: { weekday: 4, time: "18:00" } }, "2026-11-23");
    const withoutHr = presentTimesheetStatus(approved, { hrFinalReview: false, submissionDeadline: { weekday: 4, time: "18:00" } }, "2026-11-23");
    expect(withHr.detail).toMatch(/HR/);
    expect(withoutHr.label).toBe("Approved");
  });

  it("derives a status from reviews", () => {
    expect(deriveStatusFromReviews([])).toBe("submitted");
  });
});

describe("leave transitions", () => {
  it("only allows decisions on pending requests", () => {
    expect(canTransitionLeave("pending", "approved")).toBe(true);
    expect(canTransitionLeave("pending", "rejected")).toBe(true);
    expect(canTransitionLeave("approved", "rejected")).toBe(false);
    expect(canTransitionLeave("rejected", "approved")).toBe(false);
  });
});
