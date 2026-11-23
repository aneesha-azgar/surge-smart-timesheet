import { describe, expect, it } from "vitest";
import {
  acceptSuggestion,
  addEntry,
  deleteEntry,
  markSuggestionCovered,
  rejectSuggestion,
  submitTimesheet,
  undoSuggestion,
} from "../lib/services/timesheet-commands";
import { cancelLeave, requestLeave } from "../lib/services/leave-commands";
import { decideLeave, reviewTimesheet, sendTimesheetReminder } from "../lib/services/review-commands";
import { as, contextFor } from "./helpers";

const weekMinutes = (ctx: ReturnType<typeof contextFor>, employeeId = "emp-kavindi") =>
  ctx.db.entries
    .filter((e) => e.employeeId === employeeId && e.date >= "2026-11-23" && e.date <= "2026-11-29")
    .reduce((s, e) => s + e.minutes, 0);

describe("suggestion review", () => {
  it("accepts a calendar suggestion exactly once", () => {
    const ctx = contextFor("acc-kavindi");
    const first = acceptSuggestion(ctx, { suggestionId: "sug-k-10" });
    expect(first.ok).toBe(true);
    expect(weekMinutes(ctx)).toBe(23 * 60 + 90);
    const second = acceptSuggestion(ctx, { suggestionId: "sug-k-10" });
    expect(second.ok).toBe(false);
    expect(weekMinutes(ctx)).toBe(23 * 60 + 90);
  });

  it("requires a real duration for Jira and GitHub activity", () => {
    const ctx = contextFor("acc-kavindi");
    const result = acceptSuggestion(ctx, { suggestionId: "sug-k-11" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors?.minutes).toBeDefined();
    const edited = acceptSuggestion(ctx, { suggestionId: "sug-k-11", edits: { minutes: 150 } });
    expect(edited.ok).toBe(true);
    expect(ctx.db.suggestions.find((s) => s.id === "sug-k-11")!.status).toBe("edited");
  });

  it("prevents double counting when GitHub and Jira describe the same work", () => {
    const ctx = contextFor("acc-kavindi");
    acceptSuggestion(ctx, { suggestionId: "sug-k-11", edits: { minutes: 180 } });
    const before = weekMinutes(ctx);
    const commits = acceptSuggestion(ctx, { suggestionId: "sug-k-12", edits: { minutes: 120 } });
    expect(commits.ok).toBe(false);
    expect(markSuggestionCovered(ctx, { suggestionId: "sug-k-12" }).ok).toBe(true);
    expect(weekMinutes(ctx)).toBe(before);
    expect(ctx.db.suggestions.find((s) => s.id === "sug-k-12")!.status).toBe("duplicate");
  });

  it("allows logging separately only when explicitly chosen", () => {
    const ctx = contextFor("acc-kavindi");
    const result = acceptSuggestion(ctx, { suggestionId: "sug-k-13", edits: { minutes: 30 }, logSeparately: true });
    expect(result.ok).toBe(true);
  });

  it("dismisses and undoes decisions, removing created entries", () => {
    const ctx = contextFor("acc-kavindi");
    expect(rejectSuggestion(ctx, { suggestionId: "sug-k-17", reason: "Did not attend" }).ok).toBe(true);
    acceptSuggestion(ctx, { suggestionId: "sug-k-14" });
    expect(weekMinutes(ctx)).toBe(23 * 60 + 30);
    expect(undoSuggestion(ctx, { suggestionId: "sug-k-14" }).ok).toBe(true);
    expect(weekMinutes(ctx)).toBe(23 * 60);
    expect(ctx.db.suggestions.find((s) => s.id === "sug-k-14")!.status).toBe("pending");
  });

  it("returns a suggestion to review when its entry is deleted", () => {
    const ctx = contextFor("acc-kavindi");
    expect(deleteEntry(ctx, { entryId: "ent-k-tue-3" }).ok).toBe(true);
    expect(ctx.db.suggestions.find((s) => s.id === "sug-k-01")!.status).toBe("pending");
  });

  it("never lets one employee act on another's suggestions", () => {
    const ctx = contextFor("acc-ruwan");
    expect(acceptSuggestion(ctx, { suggestionId: "sug-k-10" }).ok).toBe(false);
  });
});

describe("manual entries and submission", () => {
  it("adds manual time and rejects projects the employee is not assigned to", () => {
    const ctx = contextFor("acc-kavindi");
    const okEntry = addEntry(ctx, { date: "2026-11-27", projectId: "prj-harbor", taskLabel: "HBR-77 Export", minutes: 120, note: "" });
    expect(okEntry.ok).toBe(true);
    const bad = addEntry(ctx, { date: "2026-11-27", projectId: "prj-nova", taskLabel: "Something", minutes: 60, note: "" });
    expect(bad.ok).toBe(false);
  });

  it("requires explicit confirmation and locks the week after submission", () => {
    const ctx = contextFor("acc-kavindi");
    expect(submitTimesheet(ctx, { weekStart: "2026-11-23", confirmed: false, note: "" }).ok).toBe(false);
    expect(submitTimesheet(ctx, { weekStart: "2026-11-23", confirmed: true, note: "" }).ok).toBe(true);
    const ts = ctx.db.timesheets.find((t) => t.id === "ts-kavindi-2026-11-23")!;
    expect(ts.status).toBe("submitted");
    expect(ts.projectReviews.map((r) => r.projectId).sort()).toEqual(["prj-atlas", "prj-harbor", "prj-internal"]);
    const late = addEntry(ctx, { date: "2026-11-27", projectId: "prj-atlas", taskLabel: "Late entry", minutes: 60, note: "" });
    expect(late.ok).toBe(false);
    // Reviewers are notified
    expect(ctx.db.notifications.some((n) => n.employeeId === "emp-ruwan" && n.title === "Timesheet submitted")).toBe(true);
    expect(ctx.db.notifications.some((n) => n.employeeId === "emp-shalini" && n.title === "Timesheet submitted")).toBe(true);
  });
});

describe("project-scoped review", () => {
  it("lets each manager approve only their own projects' portion", () => {
    const ctx = contextFor("acc-kavindi");
    submitTimesheet(ctx, { weekStart: "2026-11-23", confirmed: true, note: "" });
    const id = "ts-kavindi-2026-11-23";

    const ruwan = as(ctx, "acc-ruwan");
    expect(reviewTimesheet(ruwan, { timesheetId: id, decision: "approved", note: "" }).ok).toBe(true);
    const ts = ctx.db.timesheets.find((t) => t.id === id)!;
    expect(ts.projectReviews.find((r) => r.projectId === "prj-atlas")!.status).toBe("approved");
    expect(ts.projectReviews.find((r) => r.projectId === "prj-harbor")!.status).toBe("pending");
    expect(ts.status).toBe("submitted");
    expect(reviewTimesheet(ruwan, { timesheetId: id, decision: "approved", note: "" }).ok).toBe(false);

    const shalini = as(ctx, "acc-shalini");
    expect(reviewTimesheet(shalini, { timesheetId: id, decision: "approved", note: "" }).ok).toBe(true);
    expect(ts.status).toBe("approved");
  });

  it("does not let employees review or managers review their own time", () => {
    const ctx = contextFor("acc-kavindi");
    expect(reviewTimesheet(ctx, { timesheetId: "ts-dilan-2026-11-16", decision: "approved", note: "" }).ok).toBe(false);
    const ruwan = as(ctx, "acc-ruwan");
    submitTimesheet(ruwan, { weekStart: "2026-11-23", confirmed: true, note: "" });
    expect(reviewTimesheet(ruwan, { timesheetId: "ts-ruwan-2026-11-23", decision: "approved", note: "" }).ok).toBe(false);
    // Ruwan's own Atlas/Nova hours escalate to his manager.
    const shalini = as(ctx, "acc-shalini");
    expect(reviewTimesheet(shalini, { timesheetId: "ts-ruwan-2026-11-23", decision: "approved", note: "" }).ok).toBe(true);
  });

  it("requires a note when requesting changes and reopens the week", () => {
    const ctx = contextFor("acc-kavindi");
    submitTimesheet(ctx, { weekStart: "2026-11-23", confirmed: true, note: "" });
    const ruwan = as(ctx, "acc-ruwan");
    expect(reviewTimesheet(ruwan, { timesheetId: "ts-kavindi-2026-11-23", decision: "changes_requested", note: "" }).ok).toBe(false);
    expect(
      reviewTimesheet(ruwan, { timesheetId: "ts-kavindi-2026-11-23", decision: "changes_requested", note: "Please split Thursday" }).ok,
    ).toBe(true);
    expect(addEntry(ctx, { date: "2026-11-27", projectId: "prj-atlas", taskLabel: "Fix", minutes: 60, note: "" }).ok).toBe(true);
  });
});

describe("leave", () => {
  it("validates balance, overlap and past dates", () => {
    const ctx = contextFor("acc-kavindi");
    expect(requestLeave(ctx, { type: "annual", startDate: "2026-11-20", endDate: "2026-11-20", portion: "full", reason: "" }).ok).toBe(false);
    expect(requestLeave(ctx, { type: "annual", startDate: "2026-12-14", endDate: "2026-12-14", portion: "full", reason: "" }).ok).toBe(false);
    expect(requestLeave(ctx, { type: "casual", startDate: "2026-12-01", endDate: "2026-12-31", portion: "full", reason: "" }).ok).toBe(false);
    const good = requestLeave(ctx, { type: "annual", startDate: "2026-12-07", endDate: "2026-12-08", portion: "full", reason: "Trip" });
    expect(good.ok).toBe(true);
    if (good.ok) expect(good.data?.clashes).toBe(1); // Ishara has a pending request on those dates
  });

  it("only the reporting manager decides leave, with a reason for declining", () => {
    const ctx = contextFor("acc-ruwan");
    expect(decideLeave(ctx, { leaveId: "lv-i-02", decision: "rejected", note: "" }).ok).toBe(false);
    expect(decideLeave(ctx, { leaveId: "lv-i-02", decision: "approved", note: "" }).ok).toBe(true);
    expect(decideLeave(ctx, { leaveId: "lv-i-02", decision: "rejected", note: "Changed my mind" }).ok).toBe(false);
    // Amaya reports to Shalini, not Ruwan
    const amayaLeave = { ...ctx.db.leave.find((l) => l.id === "lv-a-01")!, id: "lv-a-02", status: "pending" as const };
    ctx.db.leave.push(amayaLeave);
    expect(decideLeave(ctx, { leaveId: "lv-a-02", decision: "approved", note: "" }).ok).toBe(false);
  });

  it("lets employees withdraw only their own pending requests", () => {
    const ctx = contextFor("acc-kavindi");
    expect(cancelLeave(ctx, { leaveId: "lv-k-06" }).ok).toBe(false);
    expect(cancelLeave(ctx, { leaveId: "lv-i-02" }).ok).toBe(false);
    expect(cancelLeave(ctx, { leaveId: "lv-k-07" }).ok).toBe(true);
  });
});

describe("reminders", () => {
  it("sends one in-app reminder per day to team members only", () => {
    const ctx = contextFor("acc-ruwan");
    expect(sendTimesheetReminder(ctx, { employeeId: "emp-sahan", weekStart: "2026-11-16" }).ok).toBe(true);
    expect(sendTimesheetReminder(ctx, { employeeId: "emp-sahan", weekStart: "2026-11-16" }).ok).toBe(false);
    expect(sendTimesheetReminder(ctx, { employeeId: "emp-dilan", weekStart: "2026-11-16" }).ok).toBe(false);
    expect(sendTimesheetReminder(as(ctx, "acc-kavindi"), { employeeId: "emp-sahan", weekStart: "2026-11-16" }).ok).toBe(false);
  });
});
