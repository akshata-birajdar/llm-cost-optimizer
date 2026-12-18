import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

/** Abuse protection for the intake endpoint. */
export interface IntakeGuards {
  /** True when this IP is under its hourly limit. */
  allowRequest(ip: string): Promise<boolean>;
  /** Reserve spend before calling the LLM. False when the daily cap would be exceeded. */
  reserveBudget(usd: number): Promise<boolean>;
  /** Replace the reservation with the real cost once it is known. */
  settleBudget(reservedUsd: number, actualUsd: number): Promise<void>;
}

export const REQUESTS_PER_IP_PER_HOUR = 5;
export const DEFAULT_DAILY_BUDGET_USD = 3;
/** The assignment forbids a visitor running up more than $5 a day. */
export const MAX_DAILY_BUDGET_USD = 5;

const MICRO = 1_000_000;

/** Daily cap from the environment, clamped to a safe range. */
export function resolveDailyBudget(raw: string | undefined): number {
  const parsed = Number(raw);
  if (!raw || !Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_DAILY_BUDGET_USD;
  }
  return Math.min(parsed, MAX_DAILY_BUDGET_USD);
}

function utcDay(now: Date): string {
  return now.toISOString().slice(0, 10);
}

/** Redis-backed guards: shared across serverless instances. Null when not configured. */
export function createUpstashGuards(
  env: Record<string, string | undefined> = process.env,
): IntakeGuards | null {
  const url = env.UPSTASH_REDIS_REST_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) {
    return null;
  }
  const redis = new Redis({ url, token });
  const limiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(REQUESTS_PER_IP_PER_HOUR, "1 h"),
    prefix: "intake",
  });
  const capMicro = Math.round(resolveDailyBudget(env.DAILY_LLM_BUDGET_USD) * MICRO);
  const key = () => `llm-spend:${utcDay(new Date())}`;

  return {
    async allowRequest(ip) {
      const result = await limiter.limit(ip);
      return result.success;
    },
    async reserveBudget(usd) {
      const amount = Math.max(1, Math.ceil(usd * MICRO));
      const total = await redis.incrby(key(), amount);
      if (total === amount) {
        await redis.expire(key(), 60 * 60 * 48);
      }
      if (total > capMicro) {
        await redis.decrby(key(), amount);
        return false;
      }
      return true;
    },
    async settleBudget(reservedUsd, actualUsd) {
      const delta = Math.round((actualUsd - reservedUsd) * MICRO);
      if (delta !== 0) {
        await redis.incrby(key(), delta);
      }
    },
  };
}

/**
 * In-memory guards for local development only. They reset on restart and are
 * not shared between serverless instances, so production never uses them.
 */
export function createInMemoryGuards(
  dailyBudgetUsd: number = DEFAULT_DAILY_BUDGET_USD,
  now: () => Date = () => new Date(),
): IntakeGuards {
  const hits = new Map<string, number[]>();
  const spend = new Map<string, number>();
  const cap = Math.min(dailyBudgetUsd, MAX_DAILY_BUDGET_USD);

  return {
    async allowRequest(ip) {
      const cutoff = now().getTime() - 60 * 60 * 1000;
      const recent = (hits.get(ip) ?? []).filter((time) => time > cutoff);
      if (recent.length >= REQUESTS_PER_IP_PER_HOUR) {
        hits.set(ip, recent);
        return false;
      }
      recent.push(now().getTime());
      hits.set(ip, recent);
      return true;
    },
    async reserveBudget(usd) {
      const day = utcDay(now());
      const total = (spend.get(day) ?? 0) + usd;
      if (total > cap) {
        return false;
      }
      spend.set(day, total);
      return true;
    },
    async settleBudget(reservedUsd, actualUsd) {
      const day = utcDay(now());
      spend.set(day, Math.max(0, (spend.get(day) ?? 0) + actualUsd - reservedUsd));
    },
  };
}
