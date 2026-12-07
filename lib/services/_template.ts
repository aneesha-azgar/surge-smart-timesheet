import type { ActionResult } from "../domain/types";
import { canTransition, EMPLOYEE_STATUS_TRANSITIONS } from "../domain/workflow";
import { hasPermission } from "../auth/permissions";
import type { CommandContext } from "./context";
import { fail, NOT_FOUND, notify, ok, recordAudit } from "./support";

/**
 * COMMAND TEMPLATE
 *
 * Copy this function into lib/services/<area>-commands.ts, rename it and
 * replace each step. Keep the eight steps in this order in every command, so
 * anyone on the team can review anyone's code. A finished, tested example is
 * cancelAccessRequest in ./access-commands.ts; the full recipe is in
 * docs/BACKEND.md.
 *
 * Rules
 * - Input arrives already shape-checked by a Zod schema (lib/schemas). The
 *   command checks capability, scope, state and business rules.
 * - Never throw for expected problems: return fail(). Out-of-scope records
 *   return NOT_FOUND, so nobody learns that another user's record exists.
 * - Never touch the UI or the request: no cookies, no refresh(). The action
 *   does that.
 */

/** Replace with the input type exported from lib/schemas/<area>.ts. */
interface TemplateInput {
  employeeId: string;
}

export function templateCommand(ctx: CommandContext, input: TemplateInput): ActionResult {
  const { db, actor } = ctx;

  // 1. Capability: does one of the actor's roles grant the permission?
  if (!hasPermission(actor, "employee:update")) return fail(NOT_FOUND);

  // 2. Load the record in scope. Out of scope must look like "not found".
  const employee = db.employees.find((e) => e.id === input.employeeId);
  if (!employee || employee.id === actor.employeeId) return fail(NOT_FOUND);

  // 3. Status change through the transition table in lib/domain/workflow.ts.
  if (!canTransition(EMPLOYEE_STATUS_TRANSITIONS, employee.status, "inactive")) {
    return fail("This person is already inactive.");
  }

  // 4. Business rules that need other records. Blame one field when you can:
  //    return fail("Check the highlighted fields.", { employeeId: "..." });

  // 5. Mutate.
  employee.status = "inactive";

  // 6. Audit: exactly one event, its action from the AuditAction union.
  recordAudit(db, {
    at: ctx.now,
    actorEmployeeId: actor.employeeId,
    action: "employee.deactivated",
    subjectType: "employee",
    subjectId: employee.id,
    summary: `Deactivated ${employee.name}.`,
  });

  // 7. Notify the people affected (never the actor).
  if (employee.managerId) {
    notify(db, employee.managerId, ctx.now, "Team change", `${employee.name} can no longer sign in.`, "/dashboard");
  }

  // 8. A short, human message for the toast.
  return ok(`${employee.name} deactivated`);
}
