@AGENTS.md

# Surge Smart Timesheet: project context

Smart Timesheet and Leave Management System: a University of Staffordshire COMP50074 (PPPM)
group project built for the client **Surge Global** (surge.global). It is a prototype that
uses test accounts and fictional data.

- What works and what is simulated, architecture, security model, design mapping:
  [docs/DASHBOARDS.md](docs/DASHBOARDS.md)
- Backend layers, roles and permissions, file ownership, the recipe for a new feature:
  [docs/BACKEND.md](docs/BACKEND.md)
- Setting up Microsoft sign-in: [README.md](README.md#set-up-microsoft-sign-in)

## Agreed decisions

- **Integrations:** Jira, Outlook, Microsoft 365 and GitHub. They may be simulated, since this
  is a university assignment. All connectors are read-only behind one connector interface.
- **Microsoft 365 covers calendar and sign-in.** Sign-in is Microsoft Entra ID through Auth.js
  (backlog PB01). Do not add another sign-in provider.
- **Design system:** based on surge.global. Tokens and rules live in `app/globals.css`
  (source: *Surge Global Design System Reference.xlsx*). Do not invent a new visual style.
- **No public sign-up.** HR or an administrator creates accounts and assigns roles,
  department, line manager and contract type (PB23). `/get-started` only helps a person
  who has already been added to confirm their Microsoft account the first time.
- **Roles** live in `lib/domain/enums.ts`: `employee`, `project_manager`, `department_head`,
  `hr`, `it_admin`. A person can hold several. Access is enforced on the server
  (`lib/auth/permissions.ts`), never by hiding UI alone.

## Status

**Working**
- **Sign in with Microsoft** (`auth.ts`, `lib/auth/config.ts`). It works once the three
  `AUTH_MICROSOFT_ENTRA_ID_*` values are in `.env.local`; until then the button says it
  isn't set up. The issuer must name one tenant (`common`/`organizations` are refused).
- The Microsoft email is matched to an existing employee (`lib/auth/identity.ts`). Anyone
  else lands on `/login?error=AccessDenied`. Roles always come from the account record.
- Session boundary: `getCurrentUser()` / `requireUser()` in `lib/auth/session.ts`.
  `proxy.ts` only redirects for convenience; pages and Server Actions check again.
- `/login`, `/get-started` (first-time confirmation), sign out.
- Employee and project manager dashboards, time entries, suggestion review, timesheet
  submission, PM approvals, leave requests and decisions, notifications.
- Sprint 01 foundation pages: people directory, staffing overview, connector access
  requests (docs/BACKEND.md says what each does so far).

**Simulated**
- Outlook, Jira and GitHub activity: deterministic sample data, no external calls.
- Demo mode (on in development, `SURGE_DEMO_MODE`): the `/demo` persona picker and a demo
  password for the six personas (shown on `/demo`).
- Data lives in an in-memory store that resets on restart. The date is fixed (`lib/domain/clock.ts`).

**Pending**
- Department approvals (feature 8): `/approvals` shows an "in progress" notice to department heads.
- Database (`DATABASE_URL`), real connectors, `/forgot-password`, HR and Leadership
  dashboards: see docs/DASHBOARDS.md, section 7.
- An Entra ID app registration and `.env.local` for real Microsoft sign-in.

**Never fake a successful sign-in or a failed password check.**

## Open decisions

1. **Email and password form.** Only the demo personas have passwords, and only in demo mode.
   With demo mode off the form still shows and always answers "Incorrect email or password".
   PB01 says the app stores no passwords: decide whether to hide or remove it outside demo mode.
2. **Entra ID tenant:** Surge's tenant or a team test tenant (assumption A2).
3. **Inactive employees.** Sign-in does not check `Employee.status` yet. Add that check
   when HR deactivation (feature 2) is built.
4. **Calendar consent.** Sign-in asks only for `openid profile email`. Confirm that the
   Outlook connector requests `Calendars.Read` later.
5. **Role names.** The project plan says Leadership and Administrator; the code has
   `department_head` and `it_admin`. Confirm that mapping with the client.
6. Official Surge logo files (`components/brand/SurgeLogo.tsx` is a text placeholder).

## Development

- `npm run dev` serves http://localhost:3000. Keep port 3000: the Microsoft redirect URI is
  `http://localhost:3000/api/auth/callback/microsoft-entra-id`.
- Secrets go only in `.env.local`, which Git ignores. Never commit it.
- Checks: `npm run lint`, `npm run typecheck` (generates route types first), `npm test`,
  `npm run build`.
- Work on a feature branch and open a pull request into `main`.
