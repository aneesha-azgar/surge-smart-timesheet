import { describe, expect, it } from "vitest";
import { createSeedDatabase, CURRENT_WEEK } from "../lib/data/seed";
import { buildDepartmentWorkspace } from "../lib/queries/department";
import { TODAY, userFor } from "./helpers";

const db = createSeedDatabase();
const context = { today: TODAY, weekStart: CURRENT_WEEK };
const chamath = () => buildDepartmentWorkspace(db, userFor(db, "acc-chamath"), context);

describe("department head dashboard", () => {
  it("shows only the people in the departments they head, never the head", () => {
    const data = chamath();
    expect(data.departments.map((d) => d.name)).toEqual(["Engineering", "Quality"]);
    const ids = data.timesheets.map((t) => t.employeeId);
    expect(ids).not.toContain("emp-chamath");
    expect(ids).toContain("emp-ishara"); // Quality
    expect(ids).not.toContain("emp-amaya"); // Design belongs to Shalini
    expect(data.kpis.people).toBe(ids.length);
  });

  it("shows only projects their departments own", () => {
    const owned = new Set(db.projects.filter((p) => ["dep-engineering", "dep-quality"].includes(p.departmentId)).map((p) => p.id));
    const data = chamath();
    expect(data.staffing.length).toBeGreaterThan(0);
    for (const p of data.staffing) expect(owned.has(p.id)).toBe(true);
    for (const p of data.projects) expect(owned.has(p.id)).toBe(true);
  });

  it("keeps draft hours private", () => {
    const sahan = chamath().timesheets.find((t) => t.employeeId === "emp-sahan")!;
    expect(sahan.statusCode).toBe("draft");
    expect(sahan.recordedMinutes).toBeNull();
  });

  it("shows hours and the open reviews for a submitted timesheet", () => {
    const tharindu = chamath().timesheets.find((t) => t.employeeId === "emp-tharindu")!;
    expect(tharindu.statusCode).toBe("submitted");
    expect(tharindu.recordedMinutes).toBeGreaterThan(0);
    expect(tharindu.waitingOn.map((w) => w.reviewerName)).toContain("Ruwan Jayasinghe");
  });

  it("never sends leave types", () => {
    const json = JSON.stringify(chamath());
    for (const word of ["annual", "casual", "sick"]) expect(json.toLowerCase()).not.toContain(`"${word}"`);
  });

  it("refuses anyone who is not a department head", () => {
    expect(() => buildDepartmentWorkspace(db, userFor(db, "acc-kavindi"), context)).toThrow();
    expect(() => buildDepartmentWorkspace(db, userFor(db, "acc-ruwan"), context)).toThrow();
  });
});
