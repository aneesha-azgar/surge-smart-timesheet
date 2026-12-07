import { z } from "zod";

/**
 * Building blocks shared by every input schema.
 *
 * A schema checks the SHAPE of untrusted input (types, lengths, formats) and
 * turns it into typed data. It does not check permissions, scope or business
 * rules: the service does that after parsing. One schema serves both the
 * client form (instant field errors) and the Server Action (the real check).
 */

/** Record ids such as "emp-kavindi" or "areq-01". */
export const idSchema = z
  .string({ error: "Choose an item." })
  .trim()
  .regex(/^[a-z0-9-]{1,64}$/i, "Choose an item.");

/** An ISO calendar date that exists, e.g. "2026-11-27". */
export const isoDateSchema = z
  .string({ error: "Enter a date." })
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a date.")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, "Enter a real date.");

/** Free text with a maximum length. Empty is allowed. */
export function noteSchema(max: number) {
  return z.string().trim().max(max, `Keep this under ${max} characters.`).default("");
}

/** Required free text with a minimum and maximum length. */
export function requiredText(label: string, min: number, max: number) {
  return z
    .string({ error: `Enter ${label}.` })
    .trim()
    .min(min, min <= 1 ? `Enter ${label}.` : `Enter at least ${min} characters for ${label}.`)
    .max(max, `Keep ${label} under ${max} characters.`);
}

export type ParseResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors: Record<string, string> };

/**
 * Parses untrusted input. On failure it returns the same shape as a failed
 * ActionResult, with one message per field, keyed by the field's path
 * ("hoursPerWeek", "roles.0"), so forms can show it next to the field.
 */
export function parseInput<S extends z.ZodType>(schema: S, input: unknown): ParseResult<z.output<S>> {
  const result = schema.safeParse(input);
  if (result.success) return { ok: true, data: result.data };
  const fieldErrors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "form";
    fieldErrors[key] ??= issue.message;
  }
  return { ok: false, error: "Check the highlighted fields.", fieldErrors };
}
