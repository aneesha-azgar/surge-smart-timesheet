import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSeedDatabase, DEMO_PASSWORD, DEMO_PERSONA_ACCOUNT_IDS } from "../lib/data/seed";
import { authSecret, isAuthConfigured, isMicrosoftConfigured, sessionCookieName } from "../lib/auth/config";
import { verifyDemoPassword } from "../lib/auth/demo-credentials";

beforeEach(() => {
  for (const name of ["AUTH_SECRET", "AUTH_URL", "AUTH_TRUST_HOST", "VERCEL", "SURGE_DEMO_MODE"]) vi.stubEnv(name, "");
});
afterEach(() => vi.unstubAllEnvs());

describe("failing closed", () => {
  it("treats auth as unavailable in production without AUTH_SECRET", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("AUTH_URL", "https://timesheets.example.com");
    expect(authSecret()).toBeUndefined();
    expect(isAuthConfigured()).toBe(false);

    vi.stubEnv("AUTH_SECRET", "a-real-secret");
    expect(isAuthConfigured()).toBe(true);
  });

  it("works in development without any settings", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(isAuthConfigured()).toBe(true);
  });

  it("uses a different session cookie in demo mode, so demo sessions end with it", () => {
    vi.stubEnv("SURGE_DEMO_MODE", "true");
    const demo = sessionCookieName();
    vi.stubEnv("SURGE_DEMO_MODE", "false");
    expect(sessionCookieName()).not.toBe(demo);
  });
});

describe("Microsoft settings", () => {
  beforeEach(() => {
    vi.stubEnv("AUTH_MICROSOFT_ENTRA_ID_ID", "client-id");
    vi.stubEnv("AUTH_MICROSOFT_ENTRA_ID_SECRET", "client-secret");
    vi.stubEnv("AUTH_MICROSOFT_ENTRA_ID_ISSUER", "https://login.microsoftonline.com/11111111-2222-3333-4444-555555555555/v2.0");
  });

  it("is configured only when all three values are present", () => {
    expect(isMicrosoftConfigured()).toBe(true);
    for (const name of ["ID", "SECRET", "ISSUER"]) {
      vi.stubEnv(`AUTH_MICROSOFT_ENTRA_ID_${name}`, "");
      expect(isMicrosoftConfigured()).toBe(false);
      vi.stubEnv(`AUTH_MICROSOFT_ENTRA_ID_${name}`, name === "ISSUER" ? "https://login.microsoftonline.com/11111111-2222-3333-4444-555555555555/v2.0" : "x");
    }
  });

  it.each(["common", "organizations", "consumers"])("refuses the shared issuer %s", (tenant) => {
    vi.stubEnv("AUTH_MICROSOFT_ENTRA_ID_ISSUER", `https://login.microsoftonline.com/${tenant}/v2.0`);
    expect(isMicrosoftConfigured()).toBe(false);
  });
});

describe("demo email and password", () => {
  beforeEach(() => vi.stubEnv("SURGE_DEMO_MODE", "true"));

  it("accepts the demo password for each demo persona", async () => {
    const db = createSeedDatabase();
    for (const id of DEMO_PERSONA_ACCOUNT_IDS) {
      const employeeId = db.accounts.find((a) => a.id === id)!.employeeId;
      const email = db.employees.find((e) => e.id === employeeId)!.email;
      expect(await verifyDemoPassword(db, email.toUpperCase(), DEMO_PASSWORD)).toBe(id);
    }
  });

  it("rejects a wrong password, an unknown email and other employees in the same way", async () => {
    const db = createSeedDatabase();
    expect(await verifyDemoPassword(db, "kavindi.perera@surge-global.example", "wrong")).toBeNull();
    expect(await verifyDemoPassword(db, "stranger@example.com", DEMO_PASSWORD)).toBeNull();
    expect(await verifyDemoPassword(db, "dilan.wickramasinghe@surge-global.example", DEMO_PASSWORD)).toBeNull();
    expect(await verifyDemoPassword(db, "kavindi.perera@surge-global.example", undefined)).toBeNull();
  });

  it("does not work at all when demo mode is off", async () => {
    vi.stubEnv("SURGE_DEMO_MODE", "false");
    expect(await verifyDemoPassword(createSeedDatabase(), "kavindi.perera@surge-global.example", DEMO_PASSWORD)).toBeNull();
  });
});
