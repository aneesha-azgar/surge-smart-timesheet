## What this changes

<!-- One or two sentences. Name the Sprint 01 feature number, e.g. "Feature 3: department head assigns people to a project". -->

## How to try it

<!-- Which demo persona, which page, what to click. -->

## Definition of done

- [ ] The service checks the permission **and** the scope (`lib/auth/permissions.ts`)
- [ ] Input goes through a Zod schema in `lib/schemas/`
- [ ] Every write records one audit event with an `AuditAction` name
- [ ] Status changes go through a transition table in `lib/domain/workflow.ts`
- [ ] Tests cover: happy path, wrong role, wrong scope, invalid input, invalid status change
- [ ] `npm run typecheck`, `npm run lint`, `npm test` and `npm run build` pass
- [ ] The screen uses `components/ui` and semantic tokens only (no raw hex colours, one red button)
- [ ] It works with the keyboard alone
- [ ] Contract files (`types.ts`, `enums.ts`, `permissions.ts`, `workflow.ts`, `seed.ts`, `globals.css`, `components/ui`) changed only if the lead agreed
- [ ] The demo walkthrough in `docs/` covers the new flow
