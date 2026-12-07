import { describe, expect, it } from "vitest";
import { createSeedDatabase, CURRENT_WEEK, DEMO_PERSONA_ACCOUNT_IDS } from "../lib/data/seed";
import { buildEmployeeWorkspace } from "../lib/queries/employee";
import { buildHeaderData } from "../lib/queries/header";
import { buildPeopleDirectory } from "../lib/queries/people";
import { buildStaffingOverview } from "../lib/queries/staffing";
import { buildAccessRequestList } from "../lib/queries/access";
import { TODAY, userFor } from "./helpers";

const db = createSeedDatabase();
const context = { today: TODAY, weekStart: CURRENT_WEEK };

describe("every demo persona", () => {
  it.each([...DEMO_PERSONA_ACCOUNT_IDS])("%s gets a header and an employee workspace", (accountId) => {
    const user = userFor(db, accountId);
    const header = buildHeaderData(db, user, context);
    expect(header.viewer.roles).toContain("employee");
    expect(header.viewer.roleLabel.length).toBeGreaterThan(0);
    expect(() => buildEmployeeWorkspace(db, user, context)).not.toThrow();
  });

  it("labels combined roles in a readable way", () => {
    expect(buildHeaderData(db, userFor(db, "acc-shalini"), context).viewer.roleLabel).toBe("Project manager · Department head");
    expect(buildHeaderData(db, userFor(db, "acc-kavindi"), context).viewer.roleLabel).toBe("Employee");
  });
});

describe("people directory (feature 2)", () => {
  it("lists every profile for HR, with the roles HR may grant", () => {
    const directory = buildPeopleDirectory(db, userFor(db, "acc-nadeesha"));
    expect(directory.people).toHaveLength(db.employees.length);
    expect(directory.canCreate).toBe(true);
    expect(directory.grantableRoles.map((r) => r.value)).toEqual(["employee", "project_manager", "department_head"]);
    expect(directory.people.find((p) => p.id === "emp-shalini")?.roleLabel).toBe("Project manager · Department head");
  });

  it("is not available to anyone else", () => {
    expect(() => buildPeopleDirectory(db, userFor(db, "acc-ruwan"))).toThrow();
  });
});

describe("staffing (features 3 and 4)", () => {
  const view = (accountId: string) =>
    buildStaffingOverview(db, userFor(db, accountId)).projects.map((p) => ({
      id: p.id,
      assign: p.canAssignMembers,
      roles: p.canSetRoles,
    }));

  it("shows a department head their departments' projects to staff", () => {
    expect(view("acc-chamath")).toEqual([
      { id: "prj-atlas", assign: true, roles: false },
      { id: "prj-nova", assign: true, roles: false },
    ]);
  });

  it("shows a project manager the projects they manage, to set roles", () => {
    expect(view("acc-ruwan")).toEqual([
      { id: "prj-atlas", assign: false, roles: true },
      { id: "prj-nova", assign: false, roles: true },
    ]);
  });

  it("combines both for someone who is both", () => {
    expect(view("acc-shalini")).toEqual([
      { id: "prj-harbor", assign: true, roles: true },
      { id: "prj-internal", assign: true, roles: true },
    ]);
  });

  it("lists the project manager first and labels project roles", () => {
    const atlas = buildStaffingOverview(db, userFor(db, "acc-chamath")).projects.find((p) => p.id === "prj-atlas")!;
    expect(atlas.members[0]).toMatchObject({ name: "Ruwan Jayasinghe", projectRoleLabel: "Project manager" });
    expect(atlas.members.find((m) => m.employeeId === "emp-dilan")?.projectRoleLabel).toBe("Tech lead");
  });

  it("is not available to employees", () => {
    expect(() => buildStaffingOverview(db, userFor(db, "acc-kavindi"))).toThrow();
  });
});

describe("access requests (features 5 and 6)", () => {
  it("shows IT every request, pending first, with decisions allowed on pending ones", () => {
    const list = buildAccessRequestList(db, userFor(db, "acc-malsha"));
    expect(list.isItView).toBe(true);
    expect(list.requests).toHaveLength(db.accessRequests.length);
    expect(list.requests.slice(0, 2).map((r) => r.status)).toEqual(["pending", "pending"]);
    expect(list.requests.filter((r) => r.canDecide).map((r) => r.id).sort()).toEqual(["areq-01", "areq-02"]);
  });

  it("shows a project manager only requests for their projects", () => {
    const list = buildAccessRequestList(db, userFor(db, "acc-ruwan"));
    expect(list.isItView).toBe(false);
    expect(list.requests.map((r) => r.id).sort()).toEqual(["areq-01", "areq-03", "areq-04"]);
    expect(list.requests.find((r) => r.id === "areq-01")).toMatchObject({ canCancel: true, canDecide: false });
  });

  it("is not available to employees", () => {
    expect(() => buildAccessRequestList(db, userFor(db, "acc-kavindi"))).toThrow();
  });
});
