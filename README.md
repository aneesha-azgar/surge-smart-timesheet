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
