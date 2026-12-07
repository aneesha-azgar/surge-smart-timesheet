# Backend guide

The backend counterpart of the design system. `app/globals.css` and `components/ui` keep the UI consistent; the files and rules below keep four people's server code reading like one person's. Lint and CI enforce the layer rules, so breaking them fails a PR instead of waiting for review.

## 1. Layers

```
app/(workspace)/<route>/page.tsx      Server Component: calls one DAL function, renders one page component
components/<area>/*                    Presents a view model; writes only through Server Actions
lib/server/actions/<area>.ts           "use server": session → Zod schema → command → refresh
lib/server/dal/<area>.ts               session → permission check → query
lib/queries/<area>.ts                  Role-scoped view models (+ their types): the only data sent to the browser
lib/services/<area>-commands.ts        Commands: capability → scope → state → rules → write → audit → notify
lib/schemas/<area>.ts                  Zod input schemas, shared by forms and actions
lib/auth/permissions.ts                Roles, permissions and scope helpers
lib/domain/*                           Pure TypeScript: types, enums, maths, state machines
lib/data/store.ts                      The repository (in-memory now, a database later)
```

What each layer may import is checked by `eslint.config.mjs`:

| Layer | Must not import |
| --- | --- |
| `lib/domain` | Next.js, React, `server-only`, auth, data, services, queries |
| `components` | `lib/data`, `lib/services`, `lib/server/dal`, `lib/auth/session` |
| `app` | `lib/services`, `lib/data/store` |

## 2. Contract files

These files are shared by every workstream. Change them only in a small PR that the lead reviews (`.github/CODEOWNERS`), and merge it before the feature PR that needs it.

| File | Holds |
| --- | --- |
| `lib/domain/enums.ts` | Every closed set: roles, connectors, project roles, statuses, and their labels |
| `lib/domain/types.ts` | Every entity, the `AuditAction` names and the `Database` shape |
| `lib/domain/workflow.ts` | Status presentation and transition tables |
| `lib/auth/permissions.ts` | The role → permission matrix and scope helpers |
| `lib/data/seed.ts` | Demo data and one persona per role |
| `lib/schemas/common.ts` | Shared schema pieces and `parseInput()` |
| `lib/server/actions/_shared.ts` | `run()` and `runParsed()` |
| `components/shell/nav.ts` | Navigation per role and page titles |
| `app/globals.css`, `components/ui/*` | The design system |

## 3. Roles and permissions

Every account is an employee. `UserAccount.roles` always contains `"employee"`, and other roles add responsibilities, so one person can be a project manager **and** a department head.

| Role | Adds | Scope (what the data lets them reach) |
| --- | --- | --- |
| Employee | `timesheet:own`, `leave:own` | Their own records |
| Project manager | `timesheet:review`, `leave:review`, `project:assign_role`, `connector:request`, `team:view`, `reports:view` | Projects where `project.managerId` is them |
| Department head | `project:assign_members`, `timesheet:approve`, `team:view`, `reports:view` | Departments where `department.headId` is them, and those departments' projects |
| HR | `employee:create`, `employee:update`, `employee:list` | All profiles; no hours, leave or activity |
| IT admin | `connector:decide`, `connector:list` | All access requests; no hours |

Rules:

- **Check both capability and scope.** `hasPermission(user, "project:assign_members")` says the role allows it; `canAssignMembers(db, user, projectId)` says this project is theirs. Use the scope helper when one exists.
- **Nobody approves their own work.** No one reviews their own timesheet or decides an access request they raised or that is for them (`canDecideAccessRequest`). Nobody changes their own roles; HR cannot grant HR or IT admin (`rolesGrantableBy`).
- **Out of scope looks like not found.** Return `fail(NOT_FOUND)`, never "forbidden", so nobody learns that another person's record exists.
- **Hiding a button is not protection.** Every command re-checks on the server.

## 4. Adding a feature: the recipe

Follow these steps in order. `cancelAccessRequest` is a complete, tested example of every step.

1. **Types.** Reuse the entity in `lib/domain/types.ts`. Sprint 01's entities already exist: `Department`, `ProjectAssignment`, `ConnectorAccessRequest`, `ConnectorGrant`, and the new `Employee` fields.
2. **Permission.** Use the permission and scope helper from `lib/auth/permissions.ts`. Missing one? Add it in a small contract PR.
3. **Schema.** Use or add the input schema in `lib/schemas/<area>.ts` (example: `cancelAccessRequestSchema` in `lib/schemas/access.ts`). Schemas check shape only.
4. **Command.** Copy `templateCommand` from `lib/services/_template.ts` into `lib/services/<area>-commands.ts` (example: `lib/services/access-commands.ts`).
5. **Action.** One line in `lib/server/actions/<area>.ts` (example: `lib/server/actions/access.ts`):

   ```ts
   export async function cancelAccessRequestAction(raw: unknown): Promise<ActionResult> {
     return runParsed(cancelAccessRequestSchema, raw, cancelAccessRequest);
   }
   ```

6. **Query and DAL.** Build a view model in `lib/queries/<area>.ts` that holds only what the screen shows, and expose it from `lib/server/dal/<area>.ts` behind a permission check (example: `lib/queries/access.ts`, `lib/server/dal/access.ts`).
7. **Page.** The route calls the DAL and renders a page component built from `components/ui` (example: `app/(workspace)/access-requests/page.tsx`). Use semantic tokens only: no raw hex colours, and one red button per screen.
8. **Tests.** Cover the five standard cases (section 7).

### The eight steps inside every command

```
1. Capability   hasPermission(actor, "...")            → fail(NOT_FOUND)
2. Scope        load the record through its owner     → fail(NOT_FOUND)
3. State        canTransition(TABLE, from, to)         → fail("Already decided.")
4. Rules        duplicates, capacity, dates            → fail("...", { field: "..." })
5. Write        mutate the record
6. Audit        recordAudit(db, { action: "subject.verb", ... })
7. Notify       notify(db, otherPersonId, ...)        (never the actor)
8. Return       ok("Short human message")
```

Commands never throw for expected problems, never read cookies and never call `refresh()`; the action does that.

## 5. Conventions

| Topic | Rule |
| --- | --- |
| Ids | `prefix-n` from `nextId(db, "asg")`. Prefixes: `emp`, `acc`, `dep`, `prj`, `asg`, `areq`, `grt`, `ent`, `sug`, `ts`, `lv`, `ntf`, `aud` |
| Dates | ISO strings `"2026-11-27"`; timestamps `"2026-11-27T14:32"`; never `Date` objects in the model |
| Durations | Whole minutes in the model; hours only in forms and labels |
| Audit | One event per write. `action` comes from the `AuditAction` union (`subject.verb`, past tense). `summary` is one plain sentence |
| Errors | `fail(message, fieldErrors)`. Field error keys match the schema path (`hoursPerWeek`, `roles.0`), so forms can place them |
| Messages | Short and human: "Access request cancelled", not "Operation successful" |
| Status display | `present…Status()` in `workflow.ts` returns label, detail and tone. Never colour alone |
| Enums | Add values to `enums.ts`. Types, schemas and labels update from the same list |

## 6. State machines

Every status change goes through a transition table in `lib/domain/workflow.ts`:

| Record | Transitions |
| --- | --- |
| Timesheet | draft → submitted → approved, or → changes_requested → submitted |
| Leave | pending → approved, rejected or cancelled; approved → cancelled |
| Access request | pending → approved, rejected or cancelled |
| Connector grant | active → revoked |
| Employee | active ⇄ inactive (HR deactivates leavers; profiles are never deleted) |

Project assignments have no status. Removing someone deletes the assignment and writes `assignment.removed`.

## 7. Tests

`tests/helpers.ts` gives `contextFor("acc-…")` and `as(ctx, "acc-…")` to run a command as any persona. Each command gets five tests:

1. Happy path: the record changes and one audit event is written.
2. Wrong role: someone without the permission gets `NOT_FOUND`.
3. Wrong scope: the right role on someone else's record gets `NOT_FOUND`.
4. Invalid input: the schema returns field errors.
5. Invalid status change: deciding something already decided fails.

See `tests/access-commands.test.ts` for all five.

## 8. Demo personas

Open `/demo` (development only) and continue as:

| Persona | Roles | Use for |
| --- | --- | --- |
| Kavindi Perera | Employee | Feature 7: suggestions, entries, submission |
| Ruwan Jayasinghe | Project manager (Atlas, Nova) | Features 4 and 5; existing PM review |
| Shalini De Mel | Project manager (Harbor, Internal) + department head (Delivery, Design, Operations) | Multi-role behaviour |
| Chamath Wijesinghe | Department head (Engineering, Quality) | Features 3 and 8 |
| Nadeesha Herath | HR | Feature 2 |
| Malsha Gunasekara | IT admin | Feature 6 |

Seed data already contains departments, assignments with project roles, two pending and two decided access requests, and a grant for every source that produces suggestions. No workstream has to wait for another's feature to have data.

## 9. Who owns what

| Workstream | Features | Files |
| --- | --- | --- |
| Lead | Foundation, 8 | Contract files, `review-commands.ts`, `lib/server/actions/review.ts`, `/approvals` |
| Identity and people | 1, 2 | `auth.ts`, `proxy.ts`, `lib/auth/session.ts`, `people-commands.ts`, `lib/server/actions/people.ts`, `lib/queries/people.ts`, `lib/server/dal/people.ts`, `/people`, `components/people` |
| Project staffing | 3, 4 | `assignment-commands.ts`, `lib/server/actions/staffing.ts`, `lib/queries/staffing.ts`, `lib/server/dal/staffing.ts`, `/staffing`, `components/projects` |
| Connector access | 5, 6 | `access-commands.ts`, `lib/server/actions/access.ts`, `lib/queries/access.ts`, `lib/server/dal/access.ts`, `/access-requests`, `components/access`, suggestion gating by grant |

The `/people`, `/staffing` and `/access-requests` pages start as read-only lists marked "being built". Each workstream adds its write flows there.

## 10. Moving to a database

Services and queries work on the `Database` interface in `lib/domain/types.ts`, and only `lib/data/store.ts` knows where it lives. A database needs a schema that mirrors `types.ts` (for example Prisma) and a repository behind `store.ts`. Commands change records in place today, so they will also need a save step. Plan this for Sprint 02; pages and components will not change.
