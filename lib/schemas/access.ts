import { z } from "zod";
import { ACTIVITY_SOURCES } from "../domain/enums";
import { idSchema, noteSchema, requiredText } from "./common";

/**
 * Features 5 and 6: a project manager requests connector access for an
 * employee; IT approves or rejects it.
 *
 * Shape only. The service still checks scope (canRequestConnectorAccess,
 * canDecideAccessRequest), duplicate pending requests and the status
 * transition (ACCESS_REQUEST_TRANSITIONS).
 */
export const requestAccessSchema = z
  .object({
    employeeId: idSchema,
    projectId: idSchema,
    connector: z.enum(ACTIVITY_SOURCES, "Choose a connector."),
    /** Jira project key or GitHub repository; empty for the Outlook calendar. */
    scope: z
      .string()
      .trim()
      .max(100, "Keep the scope under 100 characters.")
      .regex(/^[A-Za-z0-9._-]*$/, "Use letters, numbers, dots, dashes or underscores.")
      .default(""),
    justification: requiredText("a reason", 10, 500),
  })
  .superRefine((value, ctx) => {
    if (value.connector !== "outlook" && value.scope === "") {
      ctx.addIssue({
        code: "custom",
        path: ["scope"],
        message: value.connector === "jira" ? "Enter the Jira project key." : "Enter the repository name.",
      });
    }
    if (value.connector === "outlook" && value.scope !== "") {
      ctx.addIssue({ code: "custom", path: ["scope"], message: "Outlook access covers the calendar only. Leave this empty." });
    }
  });
export type RequestAccessInput = z.output<typeof requestAccessSchema>;

export const decideAccessSchema = z
  .object({
    requestId: idSchema,
    decision: z.enum(["approved", "rejected"], "Choose approve or reject."),
    note: noteSchema(400),
  })
  .superRefine((value, ctx) => {
    if (value.decision === "rejected" && value.note.length < 5) {
      ctx.addIssue({ code: "custom", path: ["note"], message: "Explain why (at least 5 characters)." });
    }
  });
export type DecideAccessInput = z.output<typeof decideAccessSchema>;

export const cancelAccessRequestSchema = z.object({ requestId: idSchema });
export type CancelAccessRequestInput = z.output<typeof cancelAccessRequestSchema>;
