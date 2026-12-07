import { redirect } from "next/navigation";

// This page only redirects, so there is no UI for Next.js's "instant navigation" dev check to validate.
export const instant = false;

// The home page has no content of its own, so it sends everyone to the dashboard.
// The workspace layout then sends signed-out visitors on to /demo or /login.
export default function Home() {
  redirect("/dashboard");
}
