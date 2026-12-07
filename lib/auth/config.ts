/**
 * Settings for Auth.js, read from environment variables.
 * Kept separate from auth.ts so that proxy.ts can use it without loading everything.
 */
import { isDemoModeEnabled } from "./demo-mode";

/** Sessions last one working day. */
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 8;

/** Ids of the sign-in methods. */
export const MICROSOFT_PROVIDER = "microsoft-entra-id";
export const DEMO_PASSWORD_PROVIDER = "demo-password";
export const DEMO_PERSONA_PROVIDER = "demo-persona";

function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}

/**
 * The key that encrypts the session cookie.
 * In development a fixed fallback keeps `npm run dev` working on a fresh clone
 * (it only ever protects fictional data on your own computer).
 * In production there is NO fallback: without AUTH_SECRET nobody can sign in.
 */
export function authSecret(): string | undefined {
  if (process.env.AUTH_SECRET) return process.env.AUTH_SECRET;
  return isProduction() ? undefined : "development-only-secret-not-used-in-production";
}

/** In production Auth.js must be told the site's address (AUTH_URL), or that its host is trustworthy. */
export function isHostTrusted(): boolean {
  if (!isProduction()) return true;
  return Boolean(process.env.AUTH_URL || process.env.AUTH_TRUST_HOST === "true" || process.env.VERCEL);
}

/** False means: treat everyone as signed out (fail closed). */
export function isAuthConfigured(): boolean {
  return Boolean(authSecret()) && isHostTrusted();
}

/**
 * The issuer must name ONE tenant by its id (a GUID).
 * The shared "common" and "organizations" issuers accept sign-ins from every company on
 * Microsoft, and another company could give its own user any email address. Because we match
 * people by email, that would let a stranger sign in as one of our employees.
 */
const SINGLE_TENANT_ISSUER =
  /^https:\/\/login\.microsoftonline\.com\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/v2\.0$/i;

/** True when all three Microsoft settings are filled in. */
export function isMicrosoftConfigured(): boolean {
  return Boolean(
    process.env.AUTH_MICROSOFT_ENTRA_ID_ID &&
      process.env.AUTH_MICROSOFT_ENTRA_ID_SECRET &&
      SINGLE_TENANT_ISSUER.test(process.env.AUTH_MICROSOFT_ENTRA_ID_ISSUER ?? ""),
  );
}

/**
 * Demo mode uses a different cookie name. Auth.js also mixes the name into the encryption key,
 * so a session created in demo mode stops working as soon as demo mode is switched off.
 */
export function sessionCookieName(): string {
  const prefix = isProduction() ? "__Secure-" : "";
  return `${prefix}surge${isDemoModeEnabled() ? "-demo" : ""}.session-token`;
}
