import "server-only";
import { prisma } from "./db";

/**
 * Fixed-window rate limit stored in Postgres (works on serverless, where memory is not shared).
 * Returns true if the request is allowed.
 */
export async function rateLimit(key: string, max: number, windowSec: number): Promise<boolean> {
  const now = Date.now();
  const windowStart = now - windowSec * 1000;
  const row = await prisma.rateLimit.findUnique({ where: { key } });
  if (!row || Number(row.lastRequest) < windowStart) {
    await prisma.rateLimit.upsert({
      where: { key },
      create: { key, count: 1, lastRequest: BigInt(now) },
      update: { count: 1, lastRequest: BigInt(now) },
    });
    return true;
  }
  if (row.count >= max) return false;
  await prisma.rateLimit.update({ where: { key }, data: { count: { increment: 1 } } });
  return true;
}

export function clientIp(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || "unknown";
}
