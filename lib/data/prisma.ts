import "server-only";

import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../generated/prisma/client";

const globalForPrisma = globalThis as typeof globalThis & { __surgePrisma?: PrismaClient | null };

/**
 * One shared connection to Azure MySQL, or null when DATABASE_URL is not set
 * (then the app keeps using the in-memory demo data).
 */
export function getPrisma(): PrismaClient | null {
  if (globalForPrisma.__surgePrisma !== undefined) return globalForPrisma.__surgePrisma;

  const raw = process.env.DATABASE_URL;
  if (!raw) {
    globalForPrisma.__surgePrisma = null;
    return null;
  }

  const url = new URL(raw);
  const adapter = new PrismaMariaDb({
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.slice(1),
    ssl: true,
    // Give up after 5 seconds instead of hanging when Azure blocks our IP.
    connectTimeout: 5000,
    acquireTimeout: 5000,
  });

  globalForPrisma.__surgePrisma = new PrismaClient({ adapter });
  return globalForPrisma.__surgePrisma;
}