import { describe, expect, it } from "vitest";
import { parseInput } from "../lib/schemas/common";
import { employeeProfileSchema } from "../lib/schemas/people";
import { assignMemberSchema, setProjectRoleSchema } from "../lib/schemas/staffing";
import { decideAccessSchema, requestAccessSchema } from "../lib/schemas/access";

const profile = {
  name: "Ravindu Perera",
  email: "  Ravindu.Perera@Surge-Global.example ",
  title: "Software Engineer",
  departmentId: "dep-engineering",
  managerId: "emp-ruwan",
  employmentType: "permanent",
  joinedOn: "2026-12-01",
  roles: ["project_manager"],
};

describe("employee profile schema", () => {
  it("normalises the email and always includes the employee role", () => {
    const result = parseInput(employeeProfileSchema, profile);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.email).toBe("ravindu.perera@surge-global.example");
    expect(result.data.roles).toEqual(["employee", "project_manager"]);
  });

  it("reports one message per field, keyed by the field's path", () => {
    const result = parseInput(employeeProfileSchema, { ...profile, email: "not-an-email", joinedOn: "2026-02-30", roles: ["boss"] });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.fieldErrors.email).toMatch(/valid work email/);
    expect(result.fieldErrors.joinedOn).toBe("Enter a real date.");
    expect(result.fieldErrors["roles.0"]).toBe("Choose a valid role.");
  });

  it("rejects ids that could be used for path or query injection", () => {
    const result = parseInput(employeeProfileSchema, { ...profile, departmentId: "../dep" });
    expect(result.ok).toBe(false);
  });
});

describe("staffing schemas", () => {
  it("accepts form text for hours in half-hour steps", () => {
    const ok = parseInput(assignMemberSchema, { projectId: "prj-atlas", employeeId: "emp-dilan", hoursPerWeek: "7.5" });
    expect(ok.ok && ok.data.hoursPerWeek).toBe(7.5);
    const bad = parseInput(assignMemberSchema, { projectId: "prj-atlas", employeeId: "emp-dilan", hoursPerWeek: "7.3" });
    expect(!bad.ok && bad.fieldErrors.hoursPerWeek).toBe("Use half-hour steps, like 7.5.");
    const zero = parseInput(assignMemberSchema, { projectId: "prj-atlas", employeeId: "emp-dilan", hoursPerWeek: 0 });
    expect(zero.ok).toBe(false);
  });

  it("allows clearing a project role but not inventing one", () => {
    expect(parseInput(setProjectRoleSchema, { assignmentId: "asg-01", projectRole: null }).ok).toBe(true);
    expect(parseInput(setProjectRoleSchema, { assignmentId: "asg-01", projectRole: "wizard" }).ok).toBe(false);
  });
});

describe("connector access schemas", () => {
  const request = {
    employeeId: "emp-dilan",
    projectId: "prj-atlas",
    connector: "jira",
    scope: "ATL",
    justification: "Works on Atlas issues every day.",
  };

  it("requires a scope for Jira and GitHub and forbids one for Outlook", () => {
    expect(parseInput(requestAccessSchema, request).ok).toBe(true);
    const missing = parseInput(requestAccessSchema, { ...request, scope: "" });
    expect(!missing.ok && missing.fieldErrors.scope).toBe("Enter the Jira project key.");
    const outlook = parseInput(requestAccessSchema, { ...request, connector: "outlook" });
    expect(!outlook.ok && outlook.fieldErrors.scope).toMatch(/calendar only/);
  });

  it("asks for a reason when IT rejects", () => {
    expect(parseInput(decideAccessSchema, { requestId: "areq-01", decision: "approved" }).ok).toBe(true);
    const rejected = parseInput(decideAccessSchema, { requestId: "areq-01", decision: "rejected", note: "no" });
    expect(!rejected.ok && rejected.fieldErrors.note).toBe("Explain why (at least 5 characters).");
  });
});
