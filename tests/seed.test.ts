import { describe, expect, it } from "vitest";
import { createSeedDatabase, DEMO_PERSONA_ACCOUNT_IDS } from "../lib/data/seed";
import { ROLES } from "../lib/domain/enums";

/**
 * The seed is a contract too: every workstream builds against it. These
 * checks keep it consistent as people add records.
 */
const db = createSeedDatabase();
const employeeIds = new Set(db.employees.map((e) => e.id));
const rolesOf = (employeeId: string) => db.accounts.find((a) => a.employeeId === employeeId)?.roles ?? [];

describe("seed integrity", () => {
  it("gives every employee one account that includes the employee role", () => {
    for (const e of db.employees) {
      const accounts = db.accounts.filter((a) => a.employeeId === e.id);
      expect(accounts, e.id).toHaveLength(1);
      expect(accounts[0]!.roles, e.id).toContain("employee");
    }
  });

  it("uses unique, lower-case work emails", () => {
    const emails = db.employees.map((e) => e.email);
    expect(new Set(emails).size).toBe(emails.length);
    for (const email of emails) expect(email).toBe(email.toLowerCase());
  });

  it("links people and projects to departments with a head who has the role", () => {
    const departmentIds = new Set(db.departments.map((d) => d.id));
    for (const e of db.employees) expect(departmentIds.has(e.departmentId), e.id).toBe(true);
    for (const p of db.projects) expect(departmentIds.has(p.departmentId), p.id).toBe(true);
    for (const d of db.departments) {
      expect(d.headId && employeeIds.has(d.headId), d.id).toBeTruthy();
      expect(rolesOf(d.headId!), d.id).toContain("department_head");
    }
  });

  it("gives every project manager the project manager role", () => {
    for (const p of db.projects) expect(rolesOf(p.managerId), p.id).toContain("project_manager");
  });

  it("has unique assignments that point at real people and projects", () => {
    const ids = db.assignments.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    const pairs = db.assignments.map((a) => `${a.employeeId}/${a.projectId}`);
    expect(new Set(pairs).size).toBe(pairs.length);
    for (const a of db.assignments) {
      expect(employeeIds.has(a.employeeId), a.id).toBe(true);
      expect(db.projects.some((p) => p.id === a.projectId), a.id).toBe(true);
    }
  });

  it("grants every source that already produces suggestions", () => {
    for (const s of db.suggestions) {
      const granted = db.grants.some(
        (g) => g.employeeId === s.employeeId && g.connector === s.source && g.status === "active",
      );
      expect(granted, `${s.employeeId} ${s.source}`).toBe(true);
    }
  });

  it("never lets anyone grant or decide their own access", () => {
    for (const g of db.grants) expect(g.grantedBy, g.id).not.toBe(g.employeeId);
    for (const r of db.accessRequests) {
      if (r.decidedBy) expect([r.employeeId, r.requestedBy], r.id).not.toContain(r.decidedBy);
    }
  });

  it("has a grant for every approved request", () => {
    for (const r of db.accessRequests.filter((x) => x.status === "approved")) {
      expect(db.grants.some((g) => g.requestId === r.id), r.id).toBe(true);
    }
  });

  it("offers a demo persona for every role", () => {
    const covered = new Set(
      DEMO_PERSONA_ACCOUNT_IDS.flatMap((id) => db.accounts.find((a) => a.id === id)?.roles ?? []),
    );
    for (const role of ROLES) expect(covered.has(role), role).toBe(true);
  });
});
