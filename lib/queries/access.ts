import type { AccessRequestStatus, ActivitySource, Database, SessionUser } from "../domain/types";
import { ACCESS_REQUEST_TRANSITIONS, canTransition, presentAccessRequestStatus, type StatusPresentation } from "../domain/workflow";
import { canDecideAccessRequest, hasPermission, managedProjectIds } from "../auth/permissions";

/**
 * Connector access requests (features 5 and 6). IT sees every request; a
 * project manager sees requests for the projects they manage.
 */

export interface AccessRequestRow {
  id: string;
  employeeName: string;
  projectName: string;
  projectCode: string;
  projectColour: string;
  connector: ActivitySource;
  scope: string;
  justification: string;
  requestedByName: string;
  requestedAt: string;
  status: AccessRequestStatus;
  statusView: StatusPresentation;
  decidedByName: string | null;
  decisionNote: string;
  /** Feature 6: IT may decide, and the request is still pending. */
  canDecide: boolean;
  /** The requester may still withdraw it. */
  canCancel: boolean;
}

export interface AccessRequestList {
  requests: AccessRequestRow[];
  /** True for IT: the page shows every request and the decision controls. */
  isItView: boolean;
  pendingCount: number;
}

export function buildAccessRequestList(db: Database, user: SessionUser): AccessRequestList {
  const isItView = hasPermission(user, "connector:list");
  if (!isItView && !hasPermission(user, "connector:request")) {
    throw new Error("Access requests require IT or a project manager");
  }
  const managed = new Set(managedProjectIds(db, user));
  const nameOf = (id: string | null) => (id ? (db.employees.find((e) => e.id === id)?.name ?? "Unknown") : null);

  const requests = db.accessRequests
    .filter((r) => isItView || managed.has(r.projectId) || r.requestedBy === user.employeeId)
    .map((r) => {
      const project = db.projects.find((p) => p.id === r.projectId);
      const pending = canTransition(ACCESS_REQUEST_TRANSITIONS, r.status, "approved");
      return {
        id: r.id,
        employeeName: nameOf(r.employeeId) ?? "Unknown",
        projectName: project?.name ?? "Unknown",
        projectCode: project?.code ?? "",
        projectColour: project?.colour ?? "#8a8a8a",
        connector: r.connector,
        scope: r.scope,
        justification: r.justification,
        requestedByName: nameOf(r.requestedBy) ?? "Unknown",
        requestedAt: r.requestedAt,
        status: r.status,
        statusView: presentAccessRequestStatus(r.status),
        decidedByName: nameOf(r.decidedBy),
        decisionNote: r.decisionNote,
        canDecide: pending && canDecideAccessRequest(user, r),
        canCancel: pending && r.requestedBy === user.employeeId,
      };
    })
    .sort(
      (a, b) =>
        Number(b.status === "pending") - Number(a.status === "pending") || b.requestedAt.localeCompare(a.requestedAt),
    );

  return { requests, isItView, pendingCount: requests.filter((r) => r.status === "pending").length };
}
