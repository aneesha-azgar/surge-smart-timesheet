import "server-only";

import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import MicrosoftEntraID from "next-auth/providers/microsoft-entra-id";
import {
  authSecret,
  DEMO_PASSWORD_PROVIDER,
  DEMO_PERSONA_PROVIDER,
  isHostTrusted,
  isMicrosoftConfigured,
  MICROSOFT_PROVIDER,
  SESSION_MAX_AGE_SECONDS,
  sessionCookieName,
} from "@/lib/auth/config";
import { isDemoPersona, verifyDemoPassword } from "@/lib/auth/demo-credentials";
import { isDemoModeEnabled } from "@/lib/auth/demo-mode";
import { findAccountByEmail } from "@/lib/auth/identity";
import { getDatabase } from "@/lib/data/store";

/**
 * Auth.js: the only place sessions are created.
 * The session cookie holds one thing, the accountId. Name and role are looked up from the
 * account record on every request (see lib/auth/session.ts).
 */

declare module "next-auth" {
  interface Session extends DefaultSession {
    accountId?: string;
  }
}

// Microsoft sign-in is only offered when its settings are filled in.
const microsoftProviders = isMicrosoftConfigured()
  ? [
      MicrosoftEntraID({
        clientId: process.env.AUTH_MICROSOFT_ENTRA_ID_ID,
        clientSecret: process.env.AUTH_MICROSOFT_ENTRA_ID_SECRET,
        issuer: process.env.AUTH_MICROSOFT_ENTRA_ID_ISSUER,
        // Ask only for who the person is (no access to their Microsoft data),
        // and always let them choose which account to use.
        authorization: { params: { scope: "openid profile email", prompt: "select_account" } },
        profile: (profile) => ({ id: profile.sub, email: profile.email }),
      }),
    ]
  : [];

// Demo sign-ins do not exist at all while demo mode is off, and each check repeats that rule.
const demoProviders = isDemoModeEnabled()
  ? [
      Credentials({
        id: DEMO_PASSWORD_PROVIDER,
        credentials: { email: {}, password: {} },
        async authorize({ email, password }) {
          const accountId = await verifyDemoPassword(getDatabase(), email, password);
          return accountId ? { id: accountId } : null;
        },
      }),
      Credentials({
        id: DEMO_PERSONA_PROVIDER,
        credentials: { accountId: {} },
        authorize({ accountId }) {
          return isDemoModeEnabled() && isDemoPersona(accountId) ? { id: accountId } : null;
        },
      }),
    ]
  : [];

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: authSecret(),
  trustHost: isHostTrusted(),
  providers: [...microsoftProviders, ...demoProviders],
  session: { strategy: "jwt", maxAge: SESSION_MAX_AGE_SECONDS },
  useSecureCookies: process.env.NODE_ENV === "production",
  cookies: { sessionToken: { name: sessionCookieName() } },
  // Auth.js sends people to /login for sign-in problems, as /login?error=AccessDenied etc.
  pages: { signIn: "/login", error: "/login" },
  callbacks: {
    /** May this person sign in? Returning false sends them to /login?error=AccessDenied. */
    signIn({ account, profile }) {
      if (account?.provider === MICROSOFT_PROVIDER) {
        return findAccountByEmail(getDatabase(), profile?.email) !== null;
      }
      return isDemoModeEnabled(); // the demo sign-ins were already checked in authorize()
    },

    /** What goes inside the cookie: the accountId and nothing else. */
    jwt({ token, account, profile, user }) {
      // `account` is only present at the moment of signing in.
      if (!account) return { accountId: token.accountId };
      const accountId =
        account.provider === MICROSOFT_PROVIDER ? findAccountByEmail(getDatabase(), profile?.email)?.id : user.id;
      return accountId ? { accountId } : null;
    },

    /** What auth() returns. */
    session({ session, token }) {
      return {
        expires: session.expires,
        accountId: typeof token.accountId === "string" ? token.accountId : undefined,
      };
    },
  },
});
