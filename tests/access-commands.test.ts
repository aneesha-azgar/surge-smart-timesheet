import { describe, expect, it } from "vitest";
import { NOT_FOUND } from "../lib/services/support";
import { cancelAccessRequest } from "../lib/services/access-commands";
import { templateCommand } from "../lib/services/_template";
import { cancelAccessRequestSchema } from "../lib/schemas/access";
import { parseInput } from "../lib/schemas/common";
import { ACCESS_REQUEST_TRANSITIONS, canTransition } from "../lib/domain/workflow";
import { as, contextFor } from "./helpers";

/**
 * The worked example from docs/BACKEND.md, with the five standard cases every
 * command gets.
 */
describe("cancelAccessRequest (the five standard cases)", () => {
  it("1. happy path: the requester cancels a pending request and one audit event is written", () => {
    const ctx = contextFor("acc-ruwan");
    const auditBefore = ctx.db.audit.length;
    const result = cancelAccessRequest(ctx, { requestId: "areq-01" });
    expect(result).toEqual({ ok: true, message: "Access request cancelled" });
    expect(ctx.db.accessRequests.find((r) => r.id === "areq-01")?.status).toBe("cancelled");
    expect(ctx.db.audit).toHaveLength(auditBefore + 1);
    expect(ctx.db.audit[0]).toMatchObject({ action: "access_request.cancelled", subjectId: "areq-01", actorEmployeeId: "emp-ruwan" });
  });

  it("2. wrong role: someone without connector:request gets not found", () => {
    const ctx = contextFor("acc-kavindi");
    expect(cancelAccessRequest(ctx, { requestId: "areq-01" })).toEqual({ ok: false, error: NOT_FOUND });
  });

  it("3. wrong scope: another project manager gets not found, and nothing changes", () => {
    const ctx = contextFor("acc-shalini");
    expect(cancelAccessRequest(ctx, { requestId: "areq-01" })).toEqual({ ok: false, error: NOT_FOUND });
    expect(ctx.db.accessRequests.find((r) => r.id === "areq-01")?.status).toBe("pending");
  });

  it("4. invalid input: the schema rejects it before the command runs", () => {
    const parsed = parseInput(cancelAccessRequestSchema, { requestId: "areq-01; drop" });
    expect(parsed.ok).toBe(false);
    expect(!parsed.ok && parsed.fieldErrors.requestId).toBe("Choose an item.");
  });

  it("5. invalid status change: a decided request cannot be cancelled", () => {
    const ctx = contextFor("acc-ruwan");
    const result = cancelAccessRequest(ctx, { requestId: "areq-03" });
    expect(result).toEqual({ ok: false, error: "This request has already been decided." });
    expect(canTransition(ACCESS_REQUEST_TRANSITIONS, "approved", "cancelled")).toBe(false);
  });
});

describe("command template", () => {
  it("runs as written, so copies of it start from working code", () => {
    const ctx = contextFor("acc-nadeesha");
    const result = templateCommand(ctx, { employeeId: "emp-sahan" });
    expect(result.ok).toBe(true);
    expect(ctx.db.employees.find((e) => e.id === "emp-sahan")?.status).toBe("inactive");
    expect(ctx.db.audit[0]).toMatchObject({ action: "employee.deactivated", subjectType: "employee" });
    expect(ctx.db.notifications[0]).toMatchObject({ employeeId: "emp-ruwan", title: "Team change" });
  });

  it("refuses people without the permission and the actor themself", () => {
    const ctx = contextFor("acc-nadeesha");
    expect(templateCommand(as(ctx, "acc-ruwan"), { employeeId: "emp-sahan" }).ok).toBe(false);
    expect(templateCommand(ctx, { employeeId: "emp-nadeesha" })).toEqual({ ok: false, error: NOT_FOUND });
  });
});
