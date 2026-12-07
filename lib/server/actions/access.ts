"use server";

import type { ActionResult } from "../../domain/types";
import { cancelAccessRequestSchema } from "../../schemas/access";
import { cancelAccessRequest } from "../../services/access-commands";
import { runParsed } from "./_shared";

/**
 * Connector access actions (features 5 and 6).
 * Owner: connector access workstream. Add requestAccessAction and
 * decideAccessAction here, each one line through runParsed().
 */

export async function cancelAccessRequestAction(raw: unknown): Promise<ActionResult> {
  return runParsed(cancelAccessRequestSchema, raw, cancelAccessRequest);
}
