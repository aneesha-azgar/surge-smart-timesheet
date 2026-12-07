import type { ActionResult } from "../domain/types";
import { ACCESS_REQUEST_TRANSITIONS, canTransition } from "../domain/workflow";
import { hasPermission } from "../auth/permissions";
import type { CancelAccessRequestInput } from "../schemas/access";
import type { CommandContext } from "./context";
import { fail, nameOf, NOT_FOUND, ok, recordAudit } from "./support";

/**
 * Connector access commands (features 5 and 6).
 *
 * Owner: connector access workstream. Add requestAccess and decideAccess
 * here, following the same eight steps as cancelAccessRequest below.
 */

/**
 * WORKED EXAMPLE of the command recipe (docs/BACKEND.md): the person who
 * raised a request cancels it while it is still pending.
 */
export function cancelAccessRequest(ctx: CommandContext, input: CancelAccessRequestInput): ActionResult {
  const { db, actor } = ctx;

  // 1. Capability: one of the actor's roles grants the permission.
  if (!hasPermission(actor, "connector:request")) return fail(NOT_FOUND);

  // 2. Load the record in scope. Out of scope looks exactly like "not found".
  const request = db.accessRequests.find((r) => r.id === input.requestId && r.requestedBy === actor.employeeId);
  if (!request) return fail(NOT_FOUND);

  // 3. Status change through the transition table, never an ad-hoc if.
  if (!canTransition(ACCESS_REQUEST_TRANSITIONS, request.status, "cancelled")) {
    return fail("This request has already been decided.");
  }

  // 4. Business rules that need other records: none for a cancellation.

  // 5. Mutate.
  request.status = "cancelled";
  request.decidedAt = ctx.now;

  // 6. Audit: one event, named from AuditAction.
  const what = `${request.connector}${request.scope ? ` (${request.scope})` : ""}`;
  recordAudit(db, {
    at: ctx.now,
    actorEmployeeId: actor.employeeId,
    action: "access_request.cancelled",
    subjectType: "access_request",
    subjectId: request.id,
    summary: `Cancelled the ${what} access request for ${nameOf(db, request.employeeId)}.`,
  });

  // 7. Notify the people affected: nobody else has acted on a pending request yet.

  // 8. A short message for the toast.
  return ok("Access request cancelled");
}
