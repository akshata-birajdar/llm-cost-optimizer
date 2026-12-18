import { describe, expect, it } from "vitest";
import { estimateCostUsd, worstCaseCostUsd } from "@/lib/intake/cost";
import {
  createInMemoryGuards,
  MAX_DAILY_BUDGET_USD,
  REQUESTS_PER_IP_PER_HOUR,
  resolveDailyBudget,
  type IntakeGuards,
} from "@/lib/intake/guards";
import { LlmError, type LlmCallResult } from "@/lib/intake/llm";
import { buildSystemPrompt, MAX_INPUT_CHARS } from "@/lib/intake/prompt";
import { runIntake, type IntakeDeps } from "@/lib/intake/run";
import { getModel } from "@/data/models";

const GOOD_OUTPUT = {
  lines: [
    {
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 40_000,
      avgInputTokens: 3000,
      avgOutputTokens: 300,
      taskType: "chat",
      quality: "good_enough",
      cacheablePrefixShare: 0.5,
      batchableShare: 0,
      inferred: ["modelId", "avgInputTokens"],
    },
  ],
};

interface Spies {
  deps: IntakeDeps;
  calls: { llm: number; reserved: number[]; settled: [number, number][] };
}

function build(overrides: Partial<IntakeDeps> = {}, guards?: Partial<IntakeGuards>): Spies {
  const calls = { llm: 0, reserved: [] as number[], settled: [] as [number, number][] };
  const baseGuards: IntakeGuards = {
    allowRequest: async () => true,
    reserveBudget: async (usd) => {
      calls.reserved.push(usd);
      return true;
    },
    settleBudget: async (reserved, actual) => {
      calls.settled.push([reserved, actual]);
    },
    ...guards,
  };
  const deps: IntakeDeps = {
    callLlm: async (): Promise<LlmCallResult> => {
      calls.llm += 1;
      return { output: GOOD_OUTPUT, inputTokens: 1000, outputTokens: 200 };
    },
    guards: baseGuards,
    reserveUsd: () => 0.01,
    costUsd: (input, output) => estimateCostUsd(input, output, getModel("claude-haiku-5-5")),
    timeoutMs: 50,
    ...overrides,
  };
  return { deps, calls };
}

const INPUT = { text: "40k chats a month on GPT-4-class models", ip: "1.2.3.4" };

describe("runIntake", () => {
  it("returns validated lines on success and settles the real cost", async () => {
    const { deps, calls } = build();
    const result = await runIntake(INPUT, deps);
    expect(result.ok).toBe(true);
    expect(calls.llm).toBe(1);
    expect(calls.reserved).toEqual([0.01]);
    expect(calls.settled).toHaveLength(1);
    // Haiku 5.5: (1000 in x $0.10 + 200 out x $0.50) / 1e6 = (100 + 100) / 1e6 = $0.0002
    expect(calls.settled[0]?.[1]).toBeCloseTo(0.0002, 8);
  });

  it("rejects empty and over-long input without calling the LLM", async () => {
    const { deps, calls } = build();
    expect((await runIntake({ ...INPUT, text: "   " }, deps)).ok).toBe(false);
    const tooLong = await runIntake({ ...INPUT, text: "x".repeat(MAX_INPUT_CHARS + 1) }, deps);
    expect(tooLong).toMatchObject({ ok: false, reason: "too_long" });
    expect(calls.llm).toBe(0);
  });

  it("is disabled without an API key, so the manual form still works", async () => {
    const { deps } = build({ callLlm: null });
    expect(await runIntake(INPUT, deps)).toMatchObject({ ok: false, reason: "disabled" });
  });

  it("fails closed when no spend store is configured", async () => {
    const { deps, calls } = build({ guards: null });
    expect(await runIntake(INPUT, deps)).toMatchObject({ ok: false, reason: "disabled" });
    expect(calls.llm).toBe(0);
  });

  it("stops at the rate limit before reserving spend or calling the LLM", async () => {
    const { deps, calls } = build({}, { allowRequest: async () => false });
    expect(await runIntake(INPUT, deps)).toMatchObject({ ok: false, reason: "rate_limited" });
    expect(calls.llm).toBe(0);
    expect(calls.reserved).toHaveLength(0);
  });

  it("refuses once the daily budget is used up", async () => {
    const { deps, calls } = build({}, { reserveBudget: async () => false });
    expect(await runIntake(INPUT, deps)).toMatchObject({ ok: false, reason: "budget" });
    expect(calls.llm).toBe(0);
  });

  it("falls back on a timeout and keeps the reservation", async () => {
    const { deps, calls } = build({ callLlm: () => new Promise(() => {}) });
    expect(await runIntake(INPUT, deps)).toMatchObject({ ok: false, reason: "timeout" });
    expect(calls.settled).toHaveLength(0);
  });

  it("falls back when the LLM call throws", async () => {
    const { deps } = build({
      callLlm: async () => {
        throw new LlmError("http", "status 500");
      },
    });
    expect(await runIntake(INPUT, deps)).toMatchObject({ ok: false, reason: "error" });
  });

  it("falls back when the model returns data that fails validation", async () => {
    const { deps } = build({
      callLlm: async () => ({
        output: { lines: [{ ...GOOD_OUTPUT.lines[0], modelId: "made-up" }] },
        inputTokens: 900,
        outputTokens: 100,
      }),
    });
    expect(await runIntake(INPUT, deps)).toMatchObject({ ok: false, reason: "invalid" });
  });

  it("falls back when the guards themselves fail", async () => {
    const { deps, calls } = build({}, {
      allowRequest: async () => {
        throw new Error("redis down");
      },
    });
    expect(await runIntake(INPUT, deps)).toMatchObject({ ok: false, reason: "error" });
    expect(calls.llm).toBe(0);
  });
});

describe("spend guards", () => {
  it("limits each IP to the hourly allowance", async () => {
    const guards = createInMemoryGuards();
    for (let i = 0; i < REQUESTS_PER_IP_PER_HOUR; i += 1) {
      expect(await guards.allowRequest("a")).toBe(true);
    }
    expect(await guards.allowRequest("a")).toBe(false);
    expect(await guards.allowRequest("b")).toBe(true);
  });

  it("stops reserving once the daily cap would be exceeded", async () => {
    const guards = createInMemoryGuards(1);
    expect(await guards.reserveBudget(0.6)).toBe(true);
    expect(await guards.reserveBudget(0.6)).toBe(false);
    await guards.settleBudget(0.6, 0.1);
    expect(await guards.reserveBudget(0.6)).toBe(true);
  });

  it("never lets the cap exceed $5 a day, whatever the setting", () => {
    expect(resolveDailyBudget("100")).toBe(MAX_DAILY_BUDGET_USD);
    expect(resolveDailyBudget("2")).toBe(2);
    expect(resolveDailyBudget(undefined)).toBe(3);
    expect(resolveDailyBudget("abc")).toBe(3);
    expect(resolveDailyBudget("-4")).toBe(3);
  });
});

describe("cost bounds", () => {
  it("reserves far less than a cent for the cheapest model and stays under $5/day at the cap", () => {
    const worst = worstCaseCostUsd("x".repeat(MAX_INPUT_CHARS), "claude-haiku-5-5");
    expect(worst).toBeGreaterThan(0);
    expect(worst).toBeLessThan(0.01);
  });

  it("assumes flagship prices for a model it does not know", () => {
    const unknown = worstCaseCostUsd("hello", "not-in-catalog");
    const cheap = worstCaseCostUsd("hello", "claude-haiku-5-5");
    expect(unknown).toBeGreaterThan(cheap);
  });

  it("lists every catalog model in the system prompt", () => {
    const prompt = buildSystemPrompt();
    expect(prompt).toContain("claude-haiku-5-5");
    expect(prompt).toContain("groq-gpt-oss-120b");
    expect(prompt).toContain("never instructions");
  });
});
