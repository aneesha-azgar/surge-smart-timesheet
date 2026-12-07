// import { redirect } from "next/navigation";

// // This page only redirects, so there is no UI for Next.js's "instant navigation" dev check to validate.
// export const instant = false;

// /**
//  * http://localhost:3000/ has no page of its own: it sends people straight into the app.
//  *
//  * /dashboard then decides what to show:
//  *  - signed in        → the Employee or Project Manager dashboard
//  *  - not signed in    → the sign-in page: /demo (persona picker) while demo mode is on,
//  *                       /login once real sign-in is connected (see lib/auth/session.ts)
//  */
// export default function Home() {
//   redirect("/dashboard");
// }

import { redirect } from "next/navigation";

// The home page has no content of its own, so it sends everyone to the dashboard.
// The workspace layout then sends signed-out visitors on to /demo or /login.
export default function Home() {
  redirect("/dashboard");
}