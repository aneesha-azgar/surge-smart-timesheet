import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { authSecret, isAuthConfigured, sessionCookieName } from "@/lib/auth/config";
import { signInPath } from "@/lib/auth/demo-mode";

/**
 * Runs before a page is rendered and sends people to the right place:
 *  - signed out, opening a workspace page → /demo (demo mode) or /login
 *  - signed in, opening /login            → /dashboard
 *
 * This is ONLY a convenience. The real protection is on the server: every page and every
 * Server Action checks the session again (lib/server/dal/ and lib/server/actions/).
 */
export async function proxy(request: NextRequest) {
  // Leave form submissions and Server Actions alone: they check the session themselves.
  if (request.method !== "GET" && request.method !== "HEAD") return NextResponse.next();

  const { pathname, searchParams } = request.nextUrl;
  const signedIn = await hasSession(request);

  if (pathname === "/login") {
    // Stay on /login when there is a message to read, e.g. /login?error=AccessDenied.
    const hasMessage = searchParams.has("error");
    return signedIn && !hasMessage ? redirectTo("/dashboard", request) : NextResponse.next();
  }

  return signedIn ? NextResponse.next() : redirectTo(signInPath(), request);
}

/** Only checks that the Auth.js cookie is genuine and not expired. It does not look up the account. */
async function hasSession(request: NextRequest): Promise<boolean> {
  if (!isAuthConfigured()) return false;
  const token = await getToken({ req: request, secret: authSecret(), cookieName: sessionCookieName() });
  return typeof token?.accountId === "string";
}

function redirectTo(path: string, request: NextRequest) {
  return NextResponse.redirect(new URL(path, request.url));
}

// Must be plain text (Next.js reads it while building). Add new workspace routes here.
export const config = {
  matcher: [
    "/login",
    "/dashboard/:path*",
    "/timesheets/:path*",
    "/suggestions/:path*",
    "/leave/:path*",
    "/calendar/:path*",
    "/projects/:path*",
    "/settings/:path*",
    "/approvals/:path*",
    "/team/:path*",
    "/reports/:path*",
    "/people/:path*",
    "/staffing/:path*",
    "/access-requests/:path*",
  ],
};
