import { describe, expect, it } from "vitest";
import { createSeedDatabase, CURRENT_WEEK } from "../lib/data/seed";
import { buildEmployeeWorkspace } from "../lib/queries/employee";
import { buildManagerWorkspace } from "../lib/queries/manager";
import { managedProjectIds, teamMemberIds } from "../lib/auth/permissions";
import { userFor, TODAY } from "./helpers";
import { acceptSuggestion } from "../lib/services/timesheet-commands";
import { contextFor } from "./helpers";

const context = { today: TODAY, weekStart: CURRENT_WEEK };

describe("employee workspace", () => {
  const db = createSeedDatabase();
  const ws = buildEmployeeWorkspace(db, userFor(db, "acc-kavindi"), context);

  it("contains only the signed-in employee's records", () => {
    const ownIds = new Set(db.entries.filter((e) => e.employeeId === "emp-kavindi").map((e) => e.id));
    expect(ws.entries.every((e) => ownIds.has(e.id))).toBe(true);
    expect(ws.suggestions.every((s) => s.id.startsWith("sug-k-"))).toBe(true);
  });

  it("derives KPIs from records", () => {
    expect(ws.summary.recordedMinutes).toBe(23 * 60);
    expect(ws.summary.expectedMinutes).toBe(32 * 60);
    expect(ws.pending.count).toBe(8);
    expect(ws.timesheet.status).toBe("draft");
    expect(ws.timesheet.editable).toBe(true);
  });

  it("computes leave balances from leave records", () => {
    const annual = ws.leave.balances.find((b) => b.type === "annual")!;
    expect(annual).toMatchObject({ entitlement: 14, approved: 5, pending: 1, available: 8 });
    const casual = ws.leave.balances.find((b) => b.type === "casual")!;
    expect(casual.available).toBe(4.5);
    expect(ws.leave.upcoming.map((l) => l.id)).toEqual(["lv-k-06"]);
    expect(ws.leave.pending.map((l) => l.id)).toEqual(["lv-k-07"]);
  });

  it("flags suggestions already covered by an entry", () => {
    expect(ws.suggestions.find((s) => s.id === "sug-k-13")!.coveredBy?.entryId).toBe("ent-k-wed-1");
  });

  it("hides suggestions from sources the employee switched off", () => {
    const db2 = createSeedDatabase();
    db2.preferences.find((p) => p.employeeId === "emp-kavindi")!.enabledSources.github = false;
    const ws2 = buildEmployeeWorkspace(db2, userFor(db2, "acc-kavindi"), context);
    expect(ws2.suggestions.some((s) => s.source === "github")).toBe(false);
    expect(ws2.hiddenSourceCount).toBe(2);
    expect(ws2.pending.count).toBe(6);
  });

  it("shares teammates' absences as counts only", () => {
    expect(ws.leave.teamAwayDates["2026-12-07"]).toBe(1);
    expect(JSON.stringify(ws.leave)).not.toContain("Ishara");
  });
});

describe("manager workspace", () => {
  const db = createSeedDatabase();
  const ruwan = userFor(db, "acc-ruwan");
  const ws = buildManagerWorkspace(db, ruwan, context);

  it("is limited to projects the manager runs", () => {
    expect(managedProjectIds(db, ruwan).sort()).toEqual(["prj-atlas", "prj-nova"]);
    expect(ws.projects.map((p) => p.code).sort()).toEqual(["ATL", "NOV"]);
    for (const review of ws.timesheetReviews) {
      for (const p of review.projects) expect(["ATL", "NOV"]).toContain(p.code);
    }
  });

  it("lists the team and pending work", () => {
    expect(teamMemberIds(db, ruwan).sort()).toEqual(
      ["emp-amaya", "emp-dilan", "emp-ishara", "emp-kavindi", "emp-sahan", "emp-tharindu"].sort(),
    );
    expect(ws.kpis.pendingTimesheetReviews).toBe(4);
    expect(ws.kpis.pendingLeaveReviews).toBe(3);
    expect(ws.queue.filter((q) => q.kind === "missing").map((q) => q.employeeName)).toEqual(["Sahan Rathnayake"]);
    expect(ws.queue.filter((q) => q.kind === "conflict").map((q) => q.employeeName).sort()).toEqual([
      "Dilan Wickramasinghe",
      "Tharindu Silva",
    ]);
  });

  it("never exposes draft timesheets", () => {
    const ctx = contextFor("acc-kavindi", db);
    acceptSuggestion(ctx, { suggestionId: "sug-k-10" });
    const again = buildManagerWorkspace(db, ruwan, context);
    expect(again.timesheetReviews.some((r) => r.weekStart === CURRENT_WEEK)).toBe(false);
    expect(JSON.stringify(again)).not.toContain("Atlas sprint review");
  });

  it("hides leave types for people who do not report to the manager", () => {
    const thisWeek = ws.availability[0]!;
    const amaya = thisWeek.members.find((m) => m.name === "Amaya Gunawardena")!;
    const friday = amaya.days.find((d) => d.date === "2026-11-27")!;
    expect(friday.state).toBe("leave");
    expect(friday.leaveType).toBeNull();
    const ishara = thisWeek.members.find((m) => m.name === "Ishara Fernando")!;
    expect(ishara.days.find((d) => d.date === "2026-11-25")!.leaveType).toBe("sick");
  });

  it("reports today's availability", () => {
    expect(ws.kpis).toMatchObject({ activeMembers: 6, onLeaveToday: 1, notScheduledToday: 1, availableToday: 4 });
  });

  it("flags a project whose recorded hours fall below plan with careful wording", () => {
    const nova = ws.projects.find((p) => p.code === "NOV")!;
    expect(nova.state).toBe("below_plan");
    expect(nova.note).toMatch(/not yet submitted/);
  });
});
