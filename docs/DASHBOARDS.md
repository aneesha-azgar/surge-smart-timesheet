# Employee and Project Manager home dashboards

Branch: `feature/home-dashboard` · Scope: the two home dashboards, the shared app shell, and the supporting pages their links lead to.

The product is a **timesheet assistant**, not a surveillance or performance tool:

> Connected workplace activity → suggested entries → employee review and correction → manual submission → role-scoped reporting.

---

## 1. Run it

```bash
npm install
npm run dev          # http://localhost:3000/demo
npm test             # Vitest: domain, workflow, access-control and view-model tests
npm run typecheck    # tsc --noEmit
npm run lint         # ESLint (Next.js core-web-vitals + TypeScript)
npm run build        # production build
```

Demo mode is **on in development** and **off in production** unless `SURGE_DEMO_MODE=true` is set for both `next build` and `next start`.

### Demo walkthrough (5 minutes)

1. Open `/demo` and continue as **Kavindi Perera** (Employee).
2. In **Smart activity review**, accept *Atlas sprint review & demo* (calendar event, known duration).
3. Enter `3` hours on *ATL-521 Biometric login fallback* (Jira: duration unknown, so the employee supplies it).
4. The *4 commits to atlas-mobile* GitHub card now warns **"Possibly already logged"**. Choose **Mark as covered** and no hours are double-counted.
5. Note Monday: approved casual leave **and** 2 h hotfix work are both kept.
6. **Review & submit**. The dialog lists reviewers per project, warnings and a required confirmation.
7. Account menu → **Switch demo persona** → **Ruwan Jayasinghe** (Project Manager).
8. In **Needs your attention**, review Kavindi's timesheet. Only the **Atlas** hours are visible; Harbor and Internal belong to Shalini.
9. **Request changes** with a note (or approve). Switch back to Kavindi to see the result and the notification.
10. Optional: continue as **Shalini De Mel** to review the Harbor part of the same timesheet.

Account menu → **Reset demo data** restores the starting state.

---

## 2. What is functional and what is simulated

| Area | Status |
| --- | --- |
| Suggestion review (accept, edit, add duration, dismiss, mark covered, undo) | **Functional.** Server Actions, validation, audit trail |
| Duplicate prevention (same task key and day, or same suggestion) | **Functional**, enforced on the server |
| Manual time entries (add, edit, delete) with 15-minute steps and a 24 h/day cap | **Functional** |
| Weekly totals, expected hours, leave/work coexistence | **Functional**, derived from records |
| Timesheet submission with explicit confirmation; locking after submit | **Functional** |
| Project-scoped PM review (approve, request changes with note) | **Functional** |
| Leave requests (balance, overlap, past-date and half-day validation, team-clash hint) | **Functional** |
| Leave decisions by the reporting manager (decline needs a reason) | **Functional** |
| In-app notifications and reminders | **Functional** (no email is sent) |
| Outlook, Jira and GitHub activity | **Simulated.** Deterministic sample metadata; no external calls |
| Sign-in | **Functional** through Auth.js: Microsoft Entra ID, plus a demo persona picker and demo passwords in demo mode. See section 4 |
| Persistence | **In-memory demo store.** Resets on server restart |
| Date | **Simulated:** Friday 27 Nov 2026 (`lib/domain/clock.ts`) |

---

## 3. Architecture

```
app/(workspace)/…           Routes. Server Components read data through the DAL only
  layout.tsx                Shared shell; session read inside <Suspense> (Cache Components)
  dashboard/page.tsx        Role-aware home: Employee or Project Manager
lib/domain/                 Pure TypeScript: types, dates, timesheet maths, workflow, leave, team capacity
lib/auth/permissions.ts     Role + project-scope rules (single source of truth)
auth.ts                     Auth.js: sign-in methods and what the session cookie holds
proxy.ts                    Convenience redirects (signed out → sign-in, signed in → dashboard)
lib/auth/session.ts         Session boundary: getCurrentUser() / requireUser() read auth()
lib/auth/identity.ts        Signed-in email → existing account → roles
lib/auth/config.ts          Auth settings from environment variables (fails closed)
lib/data/seed.ts            Deterministic, fictional sample data
lib/data/store.ts           In-memory repository (server-only). Swap for a database
lib/services/*              Commands: authorisation → validation → mutation → audit → notify
lib/queries/*               Role-scoped read models (the only data sent to the browser)
lib/server/dal/*            Data Access Layer used by pages (one file per area)
lib/server/actions/*        Server Actions per area: re-check session, parse untrusted input, call services
lib/server/auth-actions.ts  Server Actions for signing in and out
components/ui/*             Design-system primitives
components/shell/*          AppSidebar, AppHeader, AppShell
components/employee/*       ActivityReviewCenter, ActivitySuggestionCard, WeeklyTimesheetPreview, LeaveOverview…
components/manager/*        ApprovalQueue, TeamAvailabilityGrid, ProjectHoursChart, review dialogs…
tests/*                     Vitest
```

Business logic lives in `lib/`; components only present view models and call actions. Totals are always derived from records.

### Next.js 16 specifics

- `cacheComponents` + `partialPrefetching` are enabled. Session reads happen inside `<Suspense>`, so every workspace route builds as **Partial Prerender**: an instant static shell plus streamed personal data.
- For pages, `lib/auth/session.ts` decrypts the session cookie under `"use cache: private"` (per person, never shared, not stored on the server between requests in production). This keeps navigation instant. Server Actions always check the session again, and the account lookup is never cached.
- Mutations use Server Actions with `refresh()` from `next/cache`.
- With Cache Components, Next keeps visited routes mounted in React `<Activity>`. The shell is keyed per person so no client state leaks between personas.

---

## 4. Security and access control

- **Server-side enforcement.** Every Server Action re-resolves the session and calls a service that checks `lib/auth/permissions.ts`. Hidden navigation is only a convenience.
- **Project scope.** A project manager receives only entries for projects they manage. A manager never approves their own hours; that part routes to their reporting manager.
- **Drafts are private.** Managers never receive draft timesheets or suggestions.
- **Leave privacy.** Leave *types* are visible only to the deciding manager. Colleagues see "away" without a reason. Employees see clash *counts*, not names.
- **Input validation.** All action arguments are treated as untrusted: ids, dates, durations and lengths are checked. Errors never reveal whether another user's record exists.
- **Audit trail.** Suggestion decisions, entry changes, submissions, approvals, leave decisions, reminders and preference changes are recorded (`db.audit`).
- **No secrets in the client.** Microsoft's tokens are never stored. The session cookie is encrypted, `httpOnly`, `sameSite=lax`, `secure` in production, lasts 8 hours and holds only the `accountId`.
- **Roles are never trusted from the token or browser.** Name and role are looked up from the account record on every request, so a role change applies immediately.
- **Fails closed.** In production without `AUTH_SECRET` (or without `AUTH_URL` or another trusted-host setting) everyone is signed out. With demo mode off, the demo sign-ins do not exist.

### How sign-in works

Auth.js (`auth.ts`) is the only source of the session. There are three ways in, and all end on `/dashboard`:

| Method | Available | How the account is found |
| --- | --- | --- |
| **Sign in with Microsoft** (`/login`) | When the three `AUTH_MICROSOFT_ENTRA_ID_*` values are set | Email from Microsoft → `Employee.email` (case-insensitive). In demo mode, `SURGE_DEV_ACCOUNT_MAP` is tried as well |
| **Email and password** (`/login`) | Demo mode only, the six demo personas | scrypt hashes in `lib/auth/demo-credentials.ts`; the password is shown on `/demo` |
| **Persona picker** (`/demo`) | Demo mode only, the six demo personas | The chosen account id |

- **No public sign-up.** If no account matches, none is created. The person returns to `/login` with "Your account doesn't have access, contact your administrator." The same message appears if an account is removed while someone is signed in.
- **One tenant only.** The Microsoft issuer must contain a tenant ID. The shared `common` and `organizations` issuers accept every company on Microsoft, and another company can give its users any email address. As people are matched by email, that would allow impersonation, so those issuers count as "not configured".
- **Demo sessions end with demo mode.** Demo mode uses a different cookie name, which is also part of the encryption key, so a demo session is not valid once demo mode is off.
- **Email sign-in errors** are always "Incorrect email or password.", and an unknown email takes as long to check as a wrong password.
- **Development without `.env.local`** still works: a fixed development-only key encrypts the cookie. It is never used in production.
- **`proxy.ts` is only a convenience.** It checks that the cookie is genuine and redirects page visits. Pages and Server Actions check the session themselves. New workspace routes should be added to its `matcher`.
- **Signing out** ends the Surge session, not the Microsoft one. Microsoft asks which account to use on the next sign-in.

---

## 5. Design system mapping

Source of truth: *Surge Global Design System Reference.xlsx*. The dashboards use the **shared design system from the login workstream** (`app/globals.css`): the brand palette, the semantic tokens (`bg-primary`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-card`, `bg-muted`, `bg-accent`, `bg-panel`, `text-destructive` …), the fonts and the shared components (`Button`, `Input`, `Alert`, `Spinner`, `SurgeLogo`). Dashboard-only additions live in `app/styles/dashboard.css` (imported by `globals.css`); its base styles are scoped to `.surge-app`, so the login page is unaffected.

| Workbook | Implementation |
| --- | --- |
| Brand red `#E91D27`, maroon `#680D11`, ink `#000`/`#111`, body grey `#747474`, surfaces `#FFF`/`#FAFAFA`/`#222`, hairline `#E4E4E4`, tint `#EEE` | Shared brand palette + semantic tokens |
| Inter Tight 300/600 (headings), Instrument Sans (body/UI) | `font-display` / `font-sans` via `next/font/google` in `app/layout.tsx` |
| Spacing 4 / 8 / 12 / 16 / 20 / 36 px | Tailwind 4 px scale (`1 2 3 4 5 9`) |
| Radius 8 / 10 / 12 / 100 px; subtle shadow | `rounded-control/card` (shared), `rounded-panel/pill` (dashboard), `shadow-card` (shared) |

Shared components extended for the dashboards (backward compatible, so the login page renders exactly as before): `Button` gained `dark`, `ghost` and `danger` variants, `md`/`sm` sizes (default stays the 48 px full-width `block`), and a `buttonClasses()` helper; `Input` gained optional `hint` and `optional`. New companions follow the same API: `ButtonLink`, `IconButton`, `Select`, `Textarea`, `Checkbox`. The navigation sidebar uses the same dark brand panel (`bg-panel`) and `SurgeLogo` as the sign-in page.

Decisions taken from the workbook's contrast notes:

- White on brand red is exactly 4.5:1, so **primary (red) button labels are always 16 px**. Smaller inline actions use charcoal or outlined buttons. Red is reserved for the single main commitment per view (submit).
- `#747474` passes only on white (4.67:1). It fails on `#FAFAFA` (4.48:1) and `#EEEEEE` (4.03:1), so tinted surfaces use ink text.
- `#FF0000` and `#A2A2A2`-on-white are not used. `#A2A2A2` appears only on charcoal (6.2:1).
- **Instrument Sans has no 300 weight on Google Fonts** (only 400–700), so 400 is the lightest body weight.

**Extensions** in `app/styles/dashboard.css` (not in the workbook, needed for an application UI): status colours (success `#1B6B3A`, warning `#8A4A00`, destructive = brand maroon, info `#1E4E8C`, each on its own tint, all ≥ 5.7:1), dashboard type sizes, and chart mark colours. Status is never shown by colour alone: every badge has an icon and a text label.

Motion: CSS only (no animation library). Page and card entry runs 200–300 ms, KPI cards are staggered, progress bars animate on change, the sidebar collapses smoothly, the active-nav indicator scales, details expand, native `<dialog>` open/close transitions are used, and skeletons shimmer subtly. Everything is disabled under `prefers-reduced-motion`.

---

## 6. Assumptions and open client decisions

These are implemented as documented assumptions, not as confirmed requirements:

| Topic | Assumption | Where |
| --- | --- | --- |
| Approval chain | PM approves their project's part; **HR final review is ON** (backlog) but marked *pending client confirmation* | `db.workflow.hrFinalReview` |
| Leave approver | The employee's reporting manager | `canDecideLeave()` |
| Submission deadline | Friday 18:00 of the timesheet week | `db.workflow.submissionDeadline` |
| PM review window | 7 days after the submission deadline | `REVIEW_WINDOW_DAYS` |
| Converting signals to durations | Calendar events give a duration; Jira and GitHub never do, so the employee enters it | `durationBasis` |
| Duplicate rule | Same task key on the same day = possibly the same work | `findDuplicateEntry()` |
| Initial integrations | Outlook (Microsoft 365) and Jira first; GitHub shown as a third, switchable source | Settings → Activity sources |

---

## 7. Remaining integration work

- Real accounts: an administrator screen (or directory sync) to create accounts, and the `/forgot-password` page.
- Production email and password accounts, if the client wants them (only demo accounts have passwords today).
- Database repository behind the `Database` interface (`DATABASE_URL`).
- Real read-only connectors behind one interface, mapping external activity to `ActivitySuggestion`.
- HR and Leadership dashboards, and department-level integration settings (Administrator).
- Public-holiday calendar (e.g. Poya days) in expected-hours and leave-day calculations.
- End-to-end browser tests (e.g. Playwright), including the login flow.
