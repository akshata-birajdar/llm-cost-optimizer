import { describe, it, expect } from "vitest";
import { BASE_SCORES } from "@/data/benchmarks";
import { adjustTier, getTier, meetsRequirement, scoreToTier, TIERS } from "@/lib/tiers";

describe("meetsRequirement", () => {
  it("accepts frontier only at tier 4", () => {
    expect(meetsRequirement(4, "frontier")).toBe(true);
    expect(meetsRequirement(3, "frontier")).toBe(false);
    expect(meetsRequirement(2, "frontier")).toBe(false);
    expect(meetsRequirement(1, "frontier")).toBe(false);
  });

  it("accepts good_enough at tiers 3 and 4 but not 2", () => {
    expect(meetsRequirement(4, "good_enough")).toBe(true);
    expect(meetsRequirement(3, "good_enough")).toBe(true);
    expect(meetsRequirement(2, "good_enough")).toBe(false);
  });

  it("accepts cheapest at tiers 2, 3, and 4 but not 1", () => {
    expect(meetsRequirement(4, "cheapest")).toBe(true);
    expect(meetsRequirement(3, "cheapest")).toBe(true);
    expect(meetsRequirement(2, "cheapest")).toBe(true);
    expect(meetsRequirement(1, "cheapest")).toBe(false);
  });
});

describe("getTier", () => {
  it("returns undefined for an unknown model", () => {
    expect(getTier("unknown-model", "chat")).toBeUndefined();
  });
});

describe("scoreToTier", () => {
  it("maps the judgment cutoffs", () => {
    expect(scoreToTier(58)).toBe(4);
    expect(scoreToTier(57)).toBe(3);
    expect(scoreToTier(45)).toBe(3);
    expect(scoreToTier(44)).toBe(2);
    expect(scoreToTier(30)).toBe(2);
    expect(scoreToTier(29)).toBe(1);
  });
});

describe("adjustTier", () => {
  it("caps a positive adjustment at tier 3", () => {
    expect(adjustTier(3, "classification_extraction")).toBe(3);
    expect(adjustTier(2, "classification_extraction")).toBe(3);
  });

  it("lowers agentic work by one tier", () => {
    expect(adjustTier(3, "agentic")).toBe(2);
  });

  it("leaves chat on the base tier", () => {
    expect(adjustTier(4, "chat")).toBe(4);
  });
});

describe("TIERS", () => {
  it("omits models with no Artificial Analysis score", () => {
    const unscored = BASE_SCORES.filter((row) => row.aaIndex === null).map(
      (row) => row.modelId,
    );
    for (const modelId of unscored) {
      expect(TIERS.some((entry) => entry.modelId === modelId)).toBe(false);
    }
  });

  it("cites an https source for every entry", () => {
    for (const entry of TIERS) {
      expect(entry.sourceUrl.startsWith("https://")).toBe(true);
    }
  });
});
