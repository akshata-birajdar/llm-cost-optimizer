import { describe, it, expect } from "vitest";
import { getTier, meetsRequirement } from "@/lib/tiers";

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
