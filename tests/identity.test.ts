import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSeedDatabase } from "../lib/data/seed";
import { findAccountByEmail, findSessionUser } from "../lib/auth/identity";

// vi.stubEnv changes an environment variable for one test only.
function demoMode(on: boolean) {
  vi.stubEnv("SURGE_DEMO_MODE", on ? "true" : "false");
}

beforeEach(() => {
  vi.stubEnv("SURGE_DEV_ACCOUNT_MAP", "");
  demoMode(false);
});
afterEach(() => vi.unstubAllEnvs());

describe("finding the account for a signed-in email", () => {
  it("maps a known email to the right account and roles", () => {
    const db = createSeedDatabase();
    expect(findAccountByEmail(db, "kavindi.perera@surge-global.example")).toMatchObject({ id: "acc-kavindi", roles: ["employee"] });
    expect(findAccountByEmail(db, "ruwan.jayasinghe@surge-global.example")).toMatchObject({
      id: "acc-ruwan",
      roles: ["employee", "project_manager"],
    });
  });

  it("ignores upper/lower case and spaces around the email", () => {
    expect(findAccountByEmail(createSeedDatabase(), "  Kavindi.PERERA@Surge-Global.Example ")?.id).toBe("acc-kavindi");
  });

  it("rejects an unknown email without creating an account", () => {
    const db = createSeedDatabase();
    const before = db.accounts.length;
    expect(findAccountByEmail(db, "stranger@example.com")).toBeNull();
    expect(db.accounts).toHaveLength(before);
  });

  it("rejects a missing or wrongly typed email", () => {
    const db = createSeedDatabase();
    for (const email of [undefined, null, "", "   ", 42, ["kavindi.perera@surge-global.example"]]) {
      expect(findAccountByEmail(db, email)).toBeNull();
    }
  });

  it("rejects an employee who has no account", () => {
    const db = createSeedDatabase();
    db.accounts = db.accounts.filter((a) => a.id !== "acc-kavindi");
    expect(findAccountByEmail(db, "kavindi.perera@surge-global.example")).toBeNull();
  });

  it("gives every seeded employee a different email", () => {
    const emails = createSeedDatabase().employees.map((e) => e.email.toLowerCase());
    expect(new Set(emails).size).toBe(emails.length);
  });
});

describe("SURGE_DEV_ACCOUNT_MAP", () => {
  beforeEach(() => vi.stubEnv("SURGE_DEV_ACCOUNT_MAP", " Me@Outlook.com = acc-kavindi ,other@x.com=acc-ruwan"));

  it("maps a developer's own address while demo mode is on", () => {
    demoMode(true);
    const db = createSeedDatabase();
    expect(findAccountByEmail(db, "me@outlook.com")?.id).toBe("acc-kavindi");
    expect(findAccountByEmail(db, "OTHER@x.com")?.id).toBe("acc-ruwan");
  });

  it("is ignored when demo mode is off", () => {
    demoMode(false);
    expect(findAccountByEmail(createSeedDatabase(), "me@outlook.com")).toBeNull();
  });

  it("is ignored in production when SURGE_DEMO_MODE is not set", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SURGE_DEMO_MODE", "");
    expect(findAccountByEmail(createSeedDatabase(), "me@outlook.com")).toBeNull();
  });

  it("never invents an account, and skips malformed entries", () => {
    demoMode(true);
    vi.stubEnv("SURGE_DEV_ACCOUNT_MAP", "nobody@x.com=acc-missing,,broken,=acc-ruwan,ok@x.com=acc-shalini");
    const db = createSeedDatabase();
    expect(findAccountByEmail(db, "nobody@x.com")).toBeNull();
    expect(findAccountByEmail(db, "broken")).toBeNull();
    expect(findAccountByEmail(db, "")).toBeNull();
    expect(findAccountByEmail(db, "ok@x.com")?.id).toBe("acc-shalini");
  });

  it("cannot override a real employee's email", () => {
    demoMode(true);
    vi.stubEnv("SURGE_DEV_ACCOUNT_MAP", "kavindi.perera@surge-global.example=acc-ruwan");
    expect(findAccountByEmail(createSeedDatabase(), "kavindi.perera@surge-global.example")?.id).toBe("acc-kavindi");
  });
});

describe("building the session user", () => {
  it("always takes the roles from the account record", () => {
    const db = createSeedDatabase();
    expect(findSessionUser(db, "acc-kavindi")?.roles).toEqual(["employee"]);

    // Changing the record changes the roles at once: nothing is remembered in the token.
    db.accounts.find((a) => a.id === "acc-kavindi")!.roles = ["employee", "project_manager"];
    expect(findSessionUser(db, "acc-kavindi")?.roles).toEqual(["employee", "project_manager"]);
  });

  it("rejects an account that does not exist (for example, removed after sign-in)", () => {
    const db = createSeedDatabase();
    expect(findSessionUser(db, "acc-missing")).toBeNull();
    expect(findSessionUser(db, undefined)).toBeNull();
    expect(findSessionUser(db, { accountId: "acc-ruwan", roles: ["project_manager"] })).toBeNull();
  });

  it("marks the session as demo only while demo mode is on", () => {
    const db = createSeedDatabase();
    expect(findSessionUser(db, "acc-ruwan")?.isDemo).toBe(false);
    demoMode(true);
    expect(findSessionUser(db, "acc-ruwan")?.isDemo).toBe(true);
  });
});
