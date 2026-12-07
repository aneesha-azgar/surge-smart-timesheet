import { z } from "zod";
import { PROJECT_ROLES } from "../domain/enums";
import { idSchema } from "./common";

/**
 * Features 3 and 4: the department head staffs a project; the project
 * manager sets each person's project role.
 *
 * Shape only. The service still checks scope (canAssignMembers,
 * canSetProjectRole), that the employee is active and not already assigned,
 * and warns when weekly allocations exceed the work pattern.
 */

/** Hours arrive from a form as text; half-hour steps, 1 to 60 per week. */
const hoursPerWeekSchema = z.coerce
  .number({ error: "Enter the hours per week." })
  .min(1, "Enter at least 1 hour per week.")
  .max(60, "Enter at most 60 hours per week.")
  .multipleOf(0.5, "Use half-hour steps, like 7.5.");

export const assignMemberSchema = z.object({
  projectId: idSchema,
  employeeId: idSchema,
  hoursPerWeek: hoursPerWeekSchema,
});
export type AssignMemberInput = z.output<typeof assignMemberSchema>;

export const updateAssignmentSchema = z.object({
  assignmentId: idSchema,
  hoursPerWeek: hoursPerWeekSchema,
});
export type UpdateAssignmentInput = z.output<typeof updateAssignmentSchema>;

export const removeAssignmentSchema = z.object({ assignmentId: idSchema });
export type RemoveAssignmentInput = z.output<typeof removeAssignmentSchema>;

export const setProjectRoleSchema = z.object({
  assignmentId: idSchema,
  /** Null clears the role. */
  projectRole: z.enum(PROJECT_ROLES, "Choose a project role.").nullable(),
});
export type SetProjectRoleInput = z.output<typeof setProjectRoleSchema>;
