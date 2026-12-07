# Surge Global Smart Timesheets

Timesheet assistant: connected workplace activity becomes **suggested** entries that employees review, correct and submit themselves. Managers then see role- and project-scoped hours, leave and team capacity.

## Home dashboards (feature/home-dashboard)

```bash
npm install
npm run dev        # open http://localhost:3000/demo and pick a demo persona
npm test           # unit tests (Vitest)
npm run typecheck
npm run lint
npm run build
```

Employee and Project Manager dashboards, the shared shell, demo data and workflows are documented in [docs/DASHBOARDS.md](docs/DASHBOARDS.md), including what is functional and what is simulated, the security model, design-system mapping and open client decisions.

Backend conventions for the team (layers, roles and permissions, the recipe for adding a feature, demo personas, who owns which files) are in [docs/BACKEND.md](docs/BACKEND.md). Read it before your first Sprint 01 PR.

## Sign-in pages

- `/login`: **Sign in with Microsoft** (Microsoft Entra ID through Auth.js). In demo mode the email and password form also works for the demo personas listed on `/demo`.
- `/get-started`: first-time help. There is no public sign-up: HR or an administrator adds people, who then confirm their Microsoft 365 work account here.
- `/demo`: demo persona picker (development, or `SURGE_DEMO_MODE=true`).

Project context, what is working or simulated, and open decisions are in [CLAUDE.md](CLAUDE.md).

## Set up Microsoft sign-in

You don't need this to try the app: in development, use the persona picker at `/demo`. To make the **Sign in with Microsoft** button work:

1. In the [Azure portal](https://portal.azure.com), open **Microsoft Entra ID → App registrations → New registration**. You need a directory (tenant) where you may register apps. Some universities block this; a free Azure account gives you your own.
2. Under **Supported account types** choose:
   - **Accounts in this organizational directory only** for work or school accounts, or
   - **Personal Microsoft accounts only** to test with outlook.com, hotmail.com or live.com.
3. Under **Redirect URI** choose **Web** and enter `http://localhost:3000/api/auth/callback/microsoft-entra-id`, then **Register**.
4. Open **Certificates & secrets → New client secret** and copy its **Value** straight away (not the Secret ID; the value is shown only once).
5. Copy `.env.example` to `.env.local` (never commit it) and fill in:

   | Variable | Where to find it |
   | --- | --- |
   | `AUTH_SECRET` | Make one: `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` |
   | `AUTH_MICROSOFT_ENTRA_ID_ID` | **Overview → Application (client) ID** |
   | `AUTH_MICROSOFT_ENTRA_ID_SECRET` | The client secret **Value** from step 4 |
   | `AUTH_MICROSOFT_ENTRA_ID_ISSUER` | See below |

   | Accounts | Issuer |
   | --- | --- |
   | Work or school | `https://login.microsoftonline.com/<Directory (tenant) ID>/v2.0` (the tenant ID is on **Overview**) |
   | Personal | `https://login.microsoftonline.com/9188040d-6c67-4c5b-b112-36a304b66dad/v2.0` (Microsoft's fixed ID for personal accounts) |

   Don't use `common`, `organizations` or `consumers`, and don't add a slash at the end: the app treats those as "not set up".
6. To test with your own account, map it to a demo account (demo mode only): `SURGE_DEV_ACCOUNT_MAP=me@outlook.com=acc-kavindi`
7. Restart `npm run dev` and use the button on [http://localhost:3000/login](http://localhost:3000/login).

If Microsoft signs you in but you see "Your account doesn't have access", your email doesn't match an employee or the map above. For work accounts, check that the user's **Email** field is filled in in Microsoft Entra ID.

In production also set `AUTH_URL` to the site's address, and add that address's `/api/auth/callback/microsoft-entra-id` as a second redirect URI.

---

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
