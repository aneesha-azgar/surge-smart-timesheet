import { describe, expect, it } from "vitest";
import { createSeedDatabase, CURRENT_WEEK } from "../lib/data/seed";
import { addDays, formatWeekRange, isoWeekNumber, startOfWeek, weekdayIndex } from "../lib/domain/dates";
import { formatHours } from "../lib/domain/format";
import {
  entriesInWeek,
  findDuplicateEntry,
  groupEntriesByProject,
  summarisePendingSuggestions,
  summariseWeek,
  validateEntryInput,
} from "../lib/domain/timesheet";

const db = createSeedDatabase();
const kavindi = db.employees.find((e) => e.id === "emp-kavindi")!;
const kavindiEntries = entriesInWeek(db.entries, kavindi.id, CURRENT_WEEK);

describe("dates", () => {
  it("treats Monday as the first day of the week", () => {
    expect(weekdayIndex("2026-11-23")).toBe(0);
    expect(weekdayIndex("2026-11-29")).toBe(6);
    expect(startOfWeek("2026-11-27")).toBe("2026-11-23");
  });

  it("computes ISO week numbers and readable ranges", () => {
    expect(isoWeekNumber("2026-11-23")).toBe(48);
    expect(isoWeekNumber("2026-01-01")).toBe(1);
    expect(formatWeekRange("2026-11-23")).toBe("23 – 29 Nov 2026");
    expect(formatWeekRange("2026-11-30")).toBe("30 Nov – 6 Dec 2026");
  });

  it("formats durations as decimal hours", () => {
    expect(formatHours(450)).toBe("7.5h");
    expect(formatHours(480)).toBe("8h");
    expect(formatHours(435)).toBe("7.25h");
    expect(formatHours(0)).toBe("0h");
  });
});

describe("weekly summary", () => {
  const summary = summariseWeek(kavindi, CURRENT_WEEK, kavindiEntries, db.leave);

  it("derives recorded hours from entries", () => {
    expect(summary.recordedMinutes).toBe(23 * 60);
    expect(summary.days.map((d) => d.recordedMinutes / 60)).toEqual([2, 8, 8, 5, 0, 0, 0]);
  });

  it("reduces expected hours by approved leave only", () => {
    expect(summary.scheduledMinutes).toBe(40 * 60);
    expect(summary.expectedMinutes).toBe(32 * 60);
    expect(summary.approvedLeaveMinutes).toBe(8 * 60);
  });

  it("keeps both the approved leave and the work recorded on that day", () => {
    const monday = summary.days[0]!;
    expect(monday.approvedLeave?.type).toBe("casual");
    expect(monday.recordedMinutes).toBe(120);
    expect(monday.workedOnLeave).toBe(true);
    expect(monday.expectedMinutes).toBe(0);
  });

  it("does not let pending leave reduce expectations", () => {
    const withPending = [
      ...db.leave,
      { ...db.leave[0]!, id: "x", startDate: "2026-11-27", endDate: "2026-11-27", status: "pending" as const },
    ];
    const s = summariseWeek(kavindi, CURRENT_WEEK, kavindiEntries, withPending);
    expect(s.expectedMinutes).toBe(32 * 60);
    expect(s.days[4]!.pendingLeave).not.toBeNull();
  });

  it("groups entries by project with per-day totals that add up", () => {
    const rows = groupEntriesByProject(CURRENT_WEEK, kavindiEntries, ["prj-atlas", "prj-harbor", "prj-internal"]);
    expect(rows.map((r) => r.projectId)).toEqual(["prj-atlas", "prj-harbor", "prj-internal"]);
    const atlas = rows[0]!;
    expect(atlas.perDay.map((m) => m / 60)).toEqual([2, 5, 4.5, 3, 0, 0, 0]);
    expect(rows.reduce((s, r) => s + r.total, 0)).toBe(summary.recordedMinutes);
  });
});

describe("suggestions", () => {
  it("summarises pending suggestions without guessing unknown durations", () => {
    const mine = db.suggestions.filter((s) => s.employeeId === "emp-kavindi");
    const pending = summarisePendingSuggestions(mine);
    expect(pending.count).toBe(8);
    expect(pending.knownMinutes).toBe(90 + 30 + 60 + 60);
    expect(pending.needsDuration).toBe(4);
  });

  it("detects work that is already logged for the same task and day", () => {
    const review = db.suggestions.find((s) => s.id === "sug-k-13")!;
    expect(findDuplicateEntry(review, db.entries)?.id).toBe("ent-k-wed-1");
    const commits = db.suggestions.find((s) => s.id === "sug-k-12")!;
    expect(findDuplicateEntry(commits, db.entries)).toBeUndefined();
  });
});

describe("entry validation", () => {
  const context = { weekStart: CURRENT_WEEK, allowedProjectIds: ["prj-atlas"], otherMinutesOnDay: 0 };
  const valid = { date: "2026-11-27", projectId: "prj-atlas", taskLabel: "ATL-1 Work", minutes: 90, note: "" };

  it("accepts a well-formed entry", () => {
    expect(validateEntryInput(valid, context)).toEqual({});
  });

  it("enforces 15-minute steps and a positive duration", () => {
    expect(validateEntryInput({ ...valid, minutes: 50 }, context).minutes).toMatch(/15-minute/);
    expect(validateEntryInput({ ...valid, minutes: 0 }, context).minutes).toBeDefined();
  });

  it("caps a day at 24 recorded hours", () => {
    expect(validateEntryInput(valid, { ...context, otherMinutesOnDay: 23 * 60 }).minutes).toMatch(/24/);
  });

  it("rejects dates outside the open week and unassigned projects", () => {
    expect(validateEntryInput({ ...valid, date: addDays(CURRENT_WEEK, 7) }, context).date).toBeDefined();
    expect(validateEntryInput({ ...valid, date: "2026-02-30" }, context).date).toBeDefined();
    expect(validateEntryInput({ ...valid, projectId: "prj-nova" }, context).projectId).toBeDefined();
  });
});
