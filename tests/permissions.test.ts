import { describe, expect, it } from "vitest";
import { createSeedDatabase } from "../lib/data/seed";
import {
  canAssignMembers,
  canDecideAccessRequest,
  canRequestConnectorAccess,
  canSetProjectRole,
  departmentEmployeeIds,
  departmentProjectIds,
  hasPermission,
  normaliseRoles,
  rolesGrantableBy,
  type Permission,
} from "../lib/auth/permissions";
import { navFor } from "../components/shell/nav";
import { userFor } from "./helpers";

const db = createSeedDatabase();
const kavindi = userFor(db, "acc-kavindi");
const ruwan = userFor(db, "acc-ruwan");
const shalini = userFor(db, "acc-shalini");
const chamath = userFor(db, "acc-chamath");
const nadeesha = userFor(db, "acc-nadeesha");
const malsha = userFor(db, "acc-malsha");

describe("permission matrix", () => {
  const cases: [string, ReturnType<typeof userFor>, Permission[], Permission[]][] = [
    ["employee", kavindi, ["timesheet:own", "leave:own"], ["timesheet:review", "employee:list", "connector:decide"]],
    ["project manager", ruwan, ["timesheet:own", "timesheet:review", "project:assign_role", "connector:request"], ["project:assign_members", "timesheet:approve", "employee:create"]],
    ["department head", chamath, ["timesheet:own", "project:assign_members", "timesheet:approve"], ["timesheet:review", "project:assign_role", "connector:decide"]],
    ["HR", nadeesha, ["timesheet:own", "employee:create", "employee:update", "employee:list"], ["connector:decide", "team:view"]],
    ["IT admin", malsha, ["timesheet:own", "connector:decide", "connector:list"], ["employee:create", "connector:request"]],
  ];

  it.each(cases)("%s has exactly the expected capabilities", (_label, user, allowed, denied) => {
    for (const p of allowed) expect(hasPermission(user, p), p).toBe(true);
    for (const p of denied) expect(hasPermission(user, p), p).toBe(false);
  });

  it("combines the permissions of several roles", () => {
    expect(shalini.roles).toEqual(["employee", "project_manager", "department_head"]);
    expect(hasPermission(shalini, "timesheet:review")).toBe(true);
    expect(hasPermission(shalini, "project:assign_members")).toBe(true);
  });

  it("treats every account as an employee", () => {
    expect(normaliseRoles(["hr"])).toEqual(["employee", "hr"]);
    expect(hasPermission({ roles: ["it_admin"] }, "timesheet:own")).toBe(true);
  });
});

describe("department head scope", () => {
  it("reaches the projects and people of the departments they head", () => {
    expect(departmentProjectIds(db, chamath).sort()).toEqual(["prj-atlas", "prj-nova"]);
    expect(departmentEmployeeIds(db, chamath)).toContain("emp-ishara");
    expect(departmentEmployeeIds(db, chamath)).not.toContain("emp-chamath");
  });

  it("staffs only their own departments' projects", () => {
    expect(canAssignMembers(db, chamath, "prj-atlas")).toBe(true);
    expect(canAssignMembers(db, chamath, "prj-harbor")).toBe(false);
    expect(canAssignMembers(db, shalini, "prj-harbor")).toBe(true);
    expect(canAssignMembers(db, ruwan, "prj-atlas")).toBe(false);
  });
});

describe("project roles and connector access scope", () => {
  it("lets only the project's manager set project roles", () => {
    expect(canSetProjectRole(db, ruwan, "prj-atlas")).toBe(true);
    expect(canSetProjectRole(db, ruwan, "prj-harbor")).toBe(false);
    expect(canSetProjectRole(db, chamath, "prj-atlas")).toBe(false);
  });

  it("lets a manager request access only for people on their project", () => {
    expect(canRequestConnectorAccess(db, ruwan, "emp-dilan", "prj-atlas")).toBe(true);
    expect(canRequestConnectorAccess(db, ruwan, "emp-amaya", "prj-nova")).toBe(true);
    expect(canRequestConnectorAccess(db, ruwan, "emp-amaya", "prj-atlas")).toBe(false);
    expect(canRequestConnectorAccess(db, ruwan, "emp-amaya", "prj-harbor")).toBe(false);
    expect(canRequestConnectorAccess(db, kavindi, "emp-kavindi", "prj-atlas")).toBe(false);
  });

  it("never lets IT decide a request they raised or one for themselves", () => {
    expect(canDecideAccessRequest(malsha, { requestedBy: "emp-ruwan", employeeId: "emp-dilan" })).toBe(true);
    expect(canDecideAccessRequest(malsha, { requestedBy: "emp-ruwan", employeeId: "emp-malsha" })).toBe(false);
    expect(canDecideAccessRequest(malsha, { requestedBy: "emp-malsha", employeeId: "emp-dilan" })).toBe(false);
    expect(canDecideAccessRequest(ruwan, { requestedBy: "emp-shalini", employeeId: "emp-dilan" })).toBe(false);
  });
});

describe("role grants", () => {
  it("lets HR give everyday roles and only IT give HR and IT admin", () => {
    expect(rolesGrantableBy(nadeesha)).toEqual(["employee", "project_manager", "department_head"]);
    expect(rolesGrantableBy(malsha)).toEqual(["hr", "it_admin"]);
    expect(rolesGrantableBy(kavindi)).toEqual([]);
  });
});

describe("navigation", () => {
  const hrefs = (roles: readonly Parameters<typeof navFor>[0][number][]) =>
    navFor(roles).flatMap((s) => s.items.map((i) => i.href));

  it("adds each role's area", () => {
    expect(hrefs(chamath.roles)).toEqual(expect.arrayContaining(["/staffing", "/approvals"]));
    expect(hrefs(nadeesha.roles)).toContain("/people");
    expect(hrefs(malsha.roles)).toContain("/access-requests");
    expect(hrefs(kavindi.roles)).not.toEqual(expect.arrayContaining(["/staffing"]));
  });

  it("lists an item shared by two roles once", () => {
    const shaliniLinks = hrefs(shalini.roles);
    expect(shaliniLinks.filter((h) => h === "/staffing")).toHaveLength(1);
    expect(shaliniLinks.filter((h) => h === "/approvals")).toHaveLength(1);
  });
});
