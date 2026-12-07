import { z } from "zod";
import { EMPLOYEE_STATUSES, EMPLOYMENT_TYPES, ROLES } from "../domain/enums";
import { idSchema, isoDateSchema, requiredText } from "./common";

/**
 * Feature 2: HR creates and edits employee profiles.
 *
 * Shape only. The service still checks: the email is not already used, the
 * department and manager exist, and the actor may grant each role
 * (see rolesGrantableBy in lib/auth/permissions.ts).
 */
export const employeeProfileSchema = z.object({
  name: requiredText("the full name", 2, 120),
  email: z
    .string({ error: "Enter a work email." })
    .trim()
    .toLowerCase()
    .pipe(z.email("Enter a valid work email, like name@company.com.")),
  title: requiredText("a job title", 2, 120),
  departmentId: idSchema,
  managerId: idSchema.nullable().default(null),
  employmentType: z.enum(EMPLOYMENT_TYPES, "Choose an employment type."),
  joinedOn: isoDateSchema,
  roles: z
    .array(z.enum(ROLES, "Choose a valid role."))
    .default(["employee"])
    .transform((roles) => [...new Set(["employee" as const, ...roles])]),
});
export type EmployeeProfileInput = z.output<typeof employeeProfileSchema>;

export const updateEmployeeSchema = employeeProfileSchema.extend({ employeeId: idSchema });
export type UpdateEmployeeInput = z.output<typeof updateEmployeeSchema>;

export const setEmployeeStatusSchema = z.object({
  employeeId: idSchema,
  status: z.enum(EMPLOYEE_STATUSES, "Choose a status."),
});
export type SetEmployeeStatusInput = z.output<typeof setEmployeeStatusSchema>;
