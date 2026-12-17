import { describe, expect, it } from "vitest";
import { MODELS } from "@/data/models";
import { analyseWorkload, type WorkloadResult } from "@/lib/engine";
import { buildResultsViewModel, HIGH_SAVINGS_USD } from "@/lib/results";
import { TIERS } from "@/lib/tiers";
import type { Workload, WorkloadLine } from "@/lib/types";

function line(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "line-1",
    modelId: "claude-fable-5-2",
    requestsPerMonth: 100_000,
    avgInputTokens: 1000,
    avgOutputTokens: 300,
    taskType: "chat",
    quality: "good_enough",
    cacheablePrefixShare: 0.5,
    batchableShare: 0.3,
    ...overrides,
  };
}

/** A result with chosen totals and no lines, to test banding in isolation. */
function fakeResult(
  monthlySavings: number,
  alreadyEfficient = false,
  currentMonthly = 10_000,
): WorkloadResult {
  return {
    lines: [],
    currentMonthly,
    optimisedMonthly: currentMonthly - monthlySavings,
    monthlySavings,
    annualSavings: monthlySavings * 12,
    alreadyEfficient,
  };
}

function bandFor(savings: number, efficient = false) {
  return buildResultsViewModel([], fakeResult(savings, efficient)).band;
}

describe("result bands", () => {
  it("is low under $50 a month", () => {
    expect(bandFor(49.99)).toBe("low");
    expect(bandFor(0)).toBe("low");
  });

  it("is mid from $50 up to and including $1,000", () => {
    expect(bandFor(50)).toBe("mid");
    expect(bandFor(HIGH_SAVINGS_USD)).toBe("mid");
  });

  it("is high above $1,000", () => {
    expect(bandFor(1000.01)).toBe("high");
  });

  it("is low when flagged already efficient, unless savings are above $1,000", () => {
    expect(bandFor(200, true)).toBe("low");
    expect(bandFor(5000, true)).toBe("high");
  });
});

describe("buildResultsViewModel", () => {
  const workload: Workload = [line()];
  const result = analyseWorkload(workload, MODELS, TIERS);
  const vm = buildResultsViewModel(workload, result);

  it("lever totals add up to the monthly savings", () => {
    const total = Object.values(vm.leverTotals).reduce((a, b) => a + b, 0);
    expect(total).toBeCloseTo(vm.headline.monthlySavings, 6);
  });

  it("sizes chart bars relative to the largest lever", () => {
    const widths = vm.levers.map((lever) => lever.widthPercent);
    expect(Math.max(...widths)).toBeCloseTo(100, 6);
    expect(widths.every((width) => width >= 0 && width <= 100)).toBe(true);
  });

  it("uses display names, never raw model ids, in reasons", () => {
    for (const row of vm.lines) {
      for (const model of MODELS) {
        expect(row.reason).not.toContain(model.id);
      }
    }
  });

  it("never shows raw quality keywords in reasons", () => {
    expect(vm.lines[0]?.reason).not.toContain("good_enough");
  });

  it("returns at most three options per line", () => {
    expect(vm.lines[0]?.options.length).toBeLessThanOrEqual(3);
  });

  it("savings percent is 0 when current spend is 0", () => {
    const empty = buildResultsViewModel([], fakeResult(0, false, 0));
    expect(empty.headline.savingsPercent).toBe(0);
  });

  it("flags a current model that has no quality score", () => {
    const unscored: Workload = [line({ modelId: "mistral-small-4" })];
    const out = buildResultsViewModel(
      unscored,
      analyseWorkload(unscored, MODELS, TIERS),
    );
    expect(out.lines[0]?.currentModelUnscored).toBe(true);
    expect(out.hasUnscoredLine).toBe(true);
    expect(vm.hasUnscoredLine).toBe(false);
  });

  it("says plainly when the recommended model is below the requirement", () => {
    const weak: Workload = [
      line({ modelId: "gpt-6-luna", quality: "good_enough", cacheablePrefixShare: 0, batchableShare: 0 }),
    ];
    const out = buildResultsViewModel(weak, analyseWorkload(weak, MODELS, TIERS));
    expect(out.lines[0]?.qualityNote).toContain("below");
  });

  it("confirms the requirement when the recommendation meets it", () => {
    expect(vm.lines[0]?.qualityNote).toContain("Meets your");
  });
});
