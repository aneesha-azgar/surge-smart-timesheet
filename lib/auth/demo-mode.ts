/**
 * Demo mode: ON in development, OFF in production unless SURGE_DEMO_MODE=true.
 * Kept in its own small file so proxy.ts and the tests can use it too.
 */
export function isDemoModeEnabled(): boolean {
  if (process.env.SURGE_DEMO_MODE === "false") return false;
  return process.env.SURGE_DEMO_MODE === "true" || process.env.NODE_ENV !== "production";
}

/** Where signed-out people are sent. */
export function signInPath(): string {
  return isDemoModeEnabled() ? "/demo" : "/login";
}
