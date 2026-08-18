import { PrismaClient } from "@prisma/client";

/**
 * Singleton PrismaClient.
 * En développement, Next.js recharge les modules à chaud : sans ce cache global,
 * chaque rechargement ouvrirait un nouveau pool de connexions jusqu'à saturer PostgreSQL.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
