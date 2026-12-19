
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

export interface IpLimiter {
  allow(ip: string): Promise<boolean>;
}

const memory = new Map<string, number[]>();

function inMemory(prefix: string, limit: number, windowMs: number): IpLimiter {
  return {
    async allow(ip) {
      const key = `${prefix}:${ip}`;
      const now = Date.now();
      const recent = (memory.get(key) ?? []).filter(
        (t) => now - t < windowMs,
      );

      if (recent.length >= limit) {
        memory.set(key, recent);
        return false;
      }

      recent.push(now);
      memory.set(key, recent);
      return true;
    },
  };
}

/**
 * Development uses in-memory limits.
 * Production uses Upstash Redis and fails closed if Redis is unavailable.
 */
export function createIpLimiter(prefix: string, limit: number): IpLimiter {
  // Local development only: avoids consuming shared Redis limits while testing.
  if (process.env.NODE_ENV === "development") {
    return inMemory(prefix, limit, 60 * 60 * 1000);
  }

  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (url && token) {
    const limiter = new Ratelimit({
      redis: new Redis({ url, token }),
      limiter: Ratelimit.slidingWindow(limit, "1 h"),
      prefix,
    });

    return {
      async allow(ip) {
        try {
          return (await limiter.limit(ip)).success;
        } catch {
          return false;
        }
      },
    };
  }

  return { allow: async () => false };
}

export function clientIp(request: Request): string {
  const forwarded = request.headers
    .get("x-forwarded-for")
    ?.split(",")[0]
    ?.trim();

  return forwarded || request.headers.get("x-real-ip") || "unknown";
}
