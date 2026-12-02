import { scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { DEMO_PERSONA_ACCOUNT_IDS } from "../data/seed";
import type { Database } from "../domain/types";
import { isDemoModeEnabled } from "./demo-mode";
import { findAccountByEmail } from "./identity";

type DemoAccountId = (typeof DEMO_PERSONA_ACCOUNT_IDS)[number];

/**
 * Email + password sign-in for the three demo accounts, in demo mode only.
 * The password itself is shown on /demo. Here we only keep scrypt hashes ("salt:hash"),
 * which is how real passwords should be stored too.
 */
const DEMO_PASSWORD_HASHES: Record<DemoAccountId, string> = {
  "acc-kavindi":
    "cb1ad0b227acf78518af475ef455a8b7:709bf51a61f4b31f88cc58e660e7859332015af261190d1e417a644c23a99dce085c19ba2596f5365ede2b9898357a2c9fd9f2e97265aab4e2e7ecb1d808db4b",
  "acc-ruwan":
    "8320743a265ab5b502c57eccc070cfb0:371739f3ca83379b3a0b2c16c89aafa6d5f0fc73b3727e7bfdb7785bfd4276ca4b5b6e4319519030984407a60c91b9adf166ee237b0a3878a437430d531a077c",
  "acc-shalini":
    "4ccf068dd7167b816da1e1eb36635e33:c20e859ee8024e2d50a9c153c20b08b35c0396faf9ecb4917fb760c463203e5249cbb692fa9a540e6bf065ed1021f8bc254ecdd337bec78f5a13dd2ddb19d1ff",
};

// Checked when the email is unknown, so a wrong email takes as long as a wrong password.
// Otherwise the response time would reveal which emails exist.
const UNKNOWN_ACCOUNT_HASH = `${"0".repeat(32)}:${"0".repeat(128)}`;

const MAX_PASSWORD_LENGTH = 200;

const scryptAsync = promisify(scrypt) as (password: string, salt: Buffer, keyLength: number) => Promise<Buffer>;

export function isDemoPersona(accountId: unknown): accountId is DemoAccountId {
  return (DEMO_PERSONA_ACCOUNT_IDS as readonly unknown[]).includes(accountId);
}

async function matchesHash(password: string, stored: string): Promise<boolean> {
  const [salt, hash] = stored.split(":").map((part) => Buffer.from(part, "hex"));
  const candidate = await scryptAsync(password, salt, hash.length);
  return timingSafeEqual(candidate, hash); // compares without leaking timing information
}

/** Returns the demo account id, or null for any kind of failure. */
export async function verifyDemoPassword(db: Database, email: unknown, password: unknown): Promise<string | null> {
  if (!isDemoModeEnabled()) return null;
  if (typeof password !== "string" || password.length > MAX_PASSWORD_LENGTH) return null;

  const account = findAccountByEmail(db, email);
  const demoAccountId = account && isDemoPersona(account.id) ? account.id : null;
  const stored = demoAccountId ? DEMO_PASSWORD_HASHES[demoAccountId] : UNKNOWN_ACCOUNT_HASH;
  const matches = await matchesHash(password, stored);
  return matches ? demoAccountId : null;
}
