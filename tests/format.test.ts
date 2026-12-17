import { describe, expect, it } from "vitest";
import {
  formatPercent,
  formatRate,
  formatUsd,
  humaniseReason,
  modelName,
  qualityLabel,
  replaceModelIds,
  taskLabel,
} from "@/lib/format";

describe("formatUsd", () => {
  it("shows cents under $100", () => {
    expect(formatUsd(0)).toBe("$0.00");
    expect(formatUsd(11.5)).toBe("$11.50");
    expect(formatUsd(99.4)).toBe("$99.40");
  });

  it("shows whole dollars with separators from $100", () => {
    expect(formatUsd(138.3)).toBe("$138");
    expect(formatUsd(12345.6)).toBe("$12,346");
  });

  it("does not print $100.00 for values that round up to 100", () => {
    expect(formatUsd(99.999)).toBe("$100");
  });

  it("treats non-finite input as zero", () => {
    expect(formatUsd(Number.NaN)).toBe("$0.00");
  });
});

describe("formatRate and formatPercent", () => {
  it("keeps at least two decimals", () => {
    expect(formatRate(8)).toBe("$8.00");
    expect(formatRate(0.1)).toBe("$0.10");
    expect(formatRate(0.015)).toBe("$0.015");
  });

  it("rounds a fraction to a whole percentage", () => {
    expect(formatPercent(0.9532)).toBe("95%");
    expect(formatPercent(0)).toBe("0%");
  });
});

describe("model and label helpers", () => {
  it("replaces catalog ids with display names and leaves other text alone", () => {
    expect(replaceModelIds("Move to claude-haiku-5-5 now")).toBe(
      "Move to Claude Haiku 5.5 now",
    );
    expect(replaceModelIds("gpt-6.3-astra and gpt-6-luna")).toBe(
      "GPT-6.3 Astra and GPT-6 Luna",
    );
    expect(replaceModelIds("nothing to replace")).toBe("nothing to replace");
  });

  it("falls back to the raw id for unknown models", () => {
    expect(modelName("claude-haiku-5-5")).toBe("Claude Haiku 5.5");
    expect(modelName("made-up-model")).toBe("made-up-model");
  });

  it("has plain-English labels", () => {
    expect(taskLabel("rag_qa")).toBe("RAG / Q&A");
    expect(qualityLabel("good_enough")).toBe("Good enough is fine");
  });
});

describe("humaniseReason", () => {
  it("swaps ids and the raw quality keyword for readable text", () => {
    expect(
      humaniseReason(
        "Move from claude-fable-5-2 to gpt-6.1-terra, the cheapest model that meets the good_enough bar, then apply caching.",
      ),
    ).toBe(
      'Move from Claude Fable 5.2 to GPT-6.1 Terra, the cheapest model that meets your "Good enough is fine" requirement, then apply caching.',
    );
  });

  it("leaves other sentences unchanged", () => {
    expect(humaniseReason("Stay put.")).toBe("Stay put.");
  });
});
