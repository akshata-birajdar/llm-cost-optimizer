import { describe, it, expect } from "vitest";
import { MODELS } from "@/data/models";

const PROVIDERS = [
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "groq",
] as const;

describe("model catalog", () => {
  it("has unique ids", () => {
    const ids = MODELS.map((model) => model.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("gives priced models an https pricing page and an ISO checked date", () => {
    for (const model of MODELS) {
      if (model.inputPerMTok > 0) {
        expect(model.pricingUrl.startsWith("https://")).toBe(true);
        expect(model.checkedDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    }
  });

  it("gives priced models a positive output price", () => {
    for (const model of MODELS) {
      if (model.inputPerMTok > 0) {
        expect(model.outputPerMTok).toBeGreaterThan(0);
      }
    }
  });

  it("includes at least one model for each provider", () => {
    for (const provider of PROVIDERS) {
      expect(MODELS.some((model) => model.provider === provider)).toBe(true);
    }
  });
});
