"use server";

import type { ActionResult } from "../../domain/types";
import { cancelLeave, requestLeave } from "../../services/leave-commands";
import { id, run, text } from "./_shared";

/** Employee leave actions. */

export async function requestLeaveAction(input: {
  type: unknown;
  startDate: unknown;
  endDate: unknown;
  portion: unknown;
  reason?: unknown;
}): Promise<ActionResult<{ leaveId: string; clashes: number }>> {
  return run((ctx) =>
    requestLeave(ctx, {
      type: text(input.type, 20),
      startDate: text(input.startDate, 10),
      endDate: text(input.endDate, 10),
      portion: text(input.portion, 10),
      reason: text(input.reason, 400),
    }),
  );
}

export async function cancelLeaveAction(input: { leaveId: unknown }): Promise<ActionResult> {
  return run((ctx) => cancelLeave(ctx, { leaveId: id(input.leaveId) }));
}
