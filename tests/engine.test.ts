import { describe, it, expect } from "vitest";
import { analyseLine, analyseWorkload, baselineCost } from "@/lib/engine";
import type { ModelInfo, WorkloadLine } from "@/lib/types";
import type { TierEntry } from "@/lib/tiers";

// ---------- Fake fixtures (USD per 1M tokens). Not real prices. ----------
function fakeModel(
  id: string,
  modelClass: ModelInfo["modelClass"],
  input: number,
  output: number,
  cacheRead: number,
): ModelInfo {
  return {
    id,
    provider: "openai",
    displayName: id,
    modelClass,
    inputPerMTok: input,
    outputPerMTok: output,
    cacheWritePerMTok: null,
    cacheReadPerMTok: cacheRead,
    batchDiscount: 0.5,
    pricingUrl: "https://example.com",
    checkedDate: "2026-12-16",
  };
}

const BIG = fakeModel("big", "flagship", 10, 30, 1);
const MID = fakeModel("mid", "mid", 2, 6, 0.2);
const SMALL = fakeModel("small", "small", 0.5, 1.5, 0.05);
const MODELS_FAKE: ModelInfo[] = [BIG, MID, SMALL];

const TIERS_FAKE: TierEntry[] = [
  { modelId: "big", taskType: "chat", tier: 4, sourceUrl: "https://example.com" },
  { modelId: "mid", taskType: "chat", tier: 3, sourceUrl: "https://example.com" },
  { modelId: "small", taskType: "chat", tier: 2, sourceUrl: "https://example.com" },
];

// 100k requests, 1000 input tokens, 500 output tokens, on BIG.
function makeLine(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "line-1",
    modelId: "big",
    requestsPerMonth: 100_000,
    avgInputTokens: 1000,
    avgOutputTokens: 500,
    taskType: "chat",
    quality: "good_enough",
    cacheablePrefixShare: 0,
    batchableShare: 0,
    ...overrides,
  };
}

describe("cost engine", () => {
  it("1. baselineCost matches hand-computed values", () => {
    const line = makeLine();
    // BIG: 100000 * (1000*10 + 500*30) / 1e6 = 100000 * 25000 / 1e6 = 2500
    expect(baselineCost(line, BIG)).toBeCloseTo(2500, 6);
    // MID: 100000 * (1000*2 + 500*6) / 1e6 = 100000 * 5000 / 1e6 = 500
    expect(baselineCost(line, MID)).toBeCloseTo(500, 6);
    // SMALL: 100000 * (1000*0.5 + 500*1.5) / 1e6 = 100000 * 1250 / 1e6 = 125
    expect(baselineCost(line, SMALL)).toBeCloseTo(125, 6);
  });

  it("2. downgrade respects the quality tier", () => {
    // good_enough needs tier >= 3: MID qualifies, SMALL (tier 2) does not.
    const good = analyseLine(makeLine({ quality: "good_enough" }), MODELS_FAKE, TIERS_FAKE);
    expect(good.recommendedModelId).toBe("mid");
    // Downgrade saving: 2500 - 500 = 2000
    expect(good.leverSavings.downgrade).toBeCloseTo(2000, 6);

    // cheapest needs tier >= 2: SMALL qualifies.
    const cheap = analyseLine(makeLine({ quality: "cheapest" }), MODELS_FAKE, TIERS_FAKE);
    expect(cheap.recommendedModelId).toBe("small");

    // frontier needs tier 4: only BIG, so no downgrade.
    const frontier = analyseLine(makeLine({ quality: "frontier" }), MODELS_FAKE, TIERS_FAKE);
    expect(frontier.recommendedModelId).toBe("big");
    expect(frontier.leverSavings.downgrade).toBeCloseTo(0, 6);
  });

  it("3. caching is computed on the post-downgrade, post-routing models, not the original", () => {
    const r = analyseLine(
      makeLine({ quality: "good_enough", cacheablePrefixShare: 0.5 }),
      MODELS_FAKE,
      TIERS_FAKE,
    );
    // After downgrade: MID = 500. After routing: 0.6*125 + 0.4*500 = 275.
    // Caching on the blend (cache share 0.5):
    //   SMALL: 60000 req * (1000*(0.5*0.5 + 0.5*0.05) + 500*1.5) / 1e6
    //        = 60000 * (275 + 750) / 1e6 = 61.5
    //   MID:   40000 req * (1000*(0.5*2 + 0.5*0.2) + 500*6) / 1e6
    //        = 40000 * (1100 + 3000) / 1e6 = 164
    //   Total 225.5, so caching saving = 275 - 225.5 = 49.5
    expect(r.leverSavings.caching).toBeCloseTo(49.5, 6);
    // A BIG-based caching saving would be 2500 - 2050 = 450. Must not happen.
    expect(r.leverSavings.caching).toBeLessThan(450);
  });

  it("4. batch applies only to the waitable share", () => {
    const none = analyseLine(
      makeLine({ quality: "good_enough", batchableShare: 0 }),
      MODELS_FAKE,
      TIERS_FAKE,
    );
    expect(none.leverSavings.batch).toBeCloseTo(0, 6);

    const some = analyseLine(
      makeLine({ quality: "good_enough", batchableShare: 0.4 }),
      MODELS_FAKE,
      TIERS_FAKE,
    );
    // Cost before batch (after downgrade + routing) = 275.
    // Batch factor = 1 - 0.4 * 0.5 = 0.8, so cost = 220 and saving = 55.
    expect(some.leverSavings.batch).toBeCloseTo(55, 6);
  });

  it("5. levers are not double-counted", () => {
    const line = makeLine({
      quality: "cheapest",
      cacheablePrefixShare: 0.5,
      batchableShare: 0.4,
    });
    const r = analyseLine(line, MODELS_FAKE, TIERS_FAKE);
    const s = r.leverSavings;
    // Baseline BIG = 2500. Downgrade to SMALL = 125, saving 2375.
    // Routing: SMALL is already the cheapest tier>=2 model, saving 0.
    // Caching on SMALL: 100000 * (1000*0.275 + 750) / 1e6 = 102.5, saving 22.5.
    // Batch: 102.5 * 0.8 = 82, saving 20.5.
    // Committed: 82 * 0.8 = 65.6, saving 16.4. Final 65.6.
    expect(s.downgrade).toBeCloseTo(2375, 6);
    expect(s.routing).toBeCloseTo(0, 6);
    expect(s.caching).toBeCloseTo(22.5, 6);
    expect(s.batch).toBeCloseTo(20.5, 6);
    expect(s.committed).toBeCloseTo(16.4, 6);
    expect(r.finalCost).toBeCloseTo(65.6, 6);

    const total = s.downgrade + s.routing + s.caching + s.batch + s.committed;
    expect(r.baseline - total).toBeCloseTo(r.finalCost, 6);
    expect(r.finalCost).toBeGreaterThanOrEqual(0);
    expect(total).toBeLessThanOrEqual(r.baseline);
  });

  it("6. an already-efficient setup is flagged and gets no invented savings", () => {
    const line = makeLine({ modelId: "small", quality: "cheapest" });
    const r = analyseLine(line, MODELS_FAKE, TIERS_FAKE);
    expect(r.baseline).toBeCloseTo(125, 6);
    expect(r.leverSavings.downgrade).toBeCloseTo(0, 6);
    expect(r.leverSavings.routing).toBeCloseTo(0, 6);
    // Only the flat 20% committed discount applies: 125 * 0.2 = 25
    expect(r.leverSavings.committed).toBeCloseTo(25, 6);

    const w = analyseWorkload([line], MODELS_FAKE, TIERS_FAKE);
    // 25 < $50/month threshold
    expect(w.alreadyEfficient).toBe(true);
  });

  it("7. routing blends easy traffic to the small model, never for frontier", () => {
    const r = analyseLine(
      makeLine({ modelId: "mid", quality: "good_enough" }),
      MODELS_FAKE,
      TIERS_FAKE,
    );
    // Baseline MID = 500, no downgrade possible.
    // Blend = 0.6 * 125 + 0.4 * 500 = 75 + 200 = 275, saving = 225
    expect(r.leverSavings.downgrade).toBeCloseTo(0, 6);
    expect(r.leverSavings.routing).toBeCloseTo(225, 6);

    const f = analyseLine(
      makeLine({ modelId: "mid", quality: "frontier" }),
      MODELS_FAKE,
      TIERS_FAKE,
    );
    expect(f.leverSavings.routing).toBeCloseTo(0, 6);
  });

  it("8. workload totals equal the sum of the lines", () => {
    const lineA = makeLine({ id: "a", modelId: "big", quality: "good_enough" });
    const lineB = makeLine({ id: "b", modelId: "mid", quality: "cheapest" });
    const w = analyseWorkload([lineA, lineB], MODELS_FAKE, TIERS_FAKE);

    // Baselines: 2500 + 500 = 3000
    expect(w.currentMonthly).toBeCloseTo(3000, 6);
    const sumFinal = w.lines.reduce((acc, l) => acc + l.finalCost, 0);
    expect(w.optimisedMonthly).toBeCloseTo(sumFinal, 6);
    expect(w.monthlySavings).toBeCloseTo(w.currentMonthly - w.optimisedMonthly, 6);
    expect(w.annualSavings).toBeCloseTo(w.monthlySavings * 12, 6);
  });
});