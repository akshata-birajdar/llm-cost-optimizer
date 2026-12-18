import { describe, expect, it } from "vitest";
import { parseIntakeOutput } from "@/lib/intake/schema";

/** One line the way the model would return it. */
function rawLine(overrides: Record<string, unknown> = {}) {
  return {
    modelId: "gpt-6.2-sol",
    requestsPerMonth: 40_000,
    avgInputTokens: 3000,
    avgOutputTokens: 300,
    taskType: "chat",
    quality: "good_enough",
    cacheablePrefixShare: 0.5,
    batchableShare: 0,
    inferred: ["avgInputTokens", "quality"],
    ...overrides,
  };
}

function output(...lines: Record<string, unknown>[]) {
  return { lines };
}

describe("parseIntakeOutput", () => {
  it("accepts valid output and assigns ids", () => {
    const result = parseIntakeOutput(output(rawLine(), rawLine({ taskType: "classification_extraction" })));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.lines).toHaveLength(2);
    expect(result.lines[0]?.id).toBeTruthy();
    expect(result.lines[0]?.id).not.toBe(result.lines[1]?.id);
    expect(result.lines[0]?.inferred).toEqual(["avgInputTokens", "quality"]);
  });

  it("accepts the JSON as text", () => {
    expect(parseIntakeOutput(JSON.stringify(output(rawLine()))).ok).toBe(true);
  });

  it("rejects text that is not JSON", () => {
    const result = parseIntakeOutput("Sure! Here are your lines: ...");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.issues[0]).toMatch(/not valid JSON/);
  });

  it("rejects the wrong top-level shape", () => {
    expect(parseIntakeOutput({ workload: [] }).ok).toBe(false);
    expect(parseIntakeOutput(null).ok).toBe(false);
    expect(parseIntakeOutput([rawLine()]).ok).toBe(false);
  });

  it("rejects an empty list of lines", () => {
    expect(parseIntakeOutput(output()).ok).toBe(false);
  });

  it("rejects more than ten lines", () => {
    const eleven = Array.from({ length: 11 }, () => rawLine());
    expect(parseIntakeOutput({ lines: eleven }).ok).toBe(false);
  });

  it("rejects an unknown model id", () => {
    expect(parseIntakeOutput(output(rawLine({ modelId: "gpt-4-turbo" }))).ok).toBe(false);
  });

  it("rejects a task type or quality outside the allowed values", () => {
    expect(parseIntakeOutput(output(rawLine({ taskType: "poetry" }))).ok).toBe(false);
    expect(parseIntakeOutput(output(rawLine({ quality: "premium" }))).ok).toBe(false);
  });

  it("rejects negative or zero token counts and zero requests", () => {
    expect(parseIntakeOutput(output(rawLine({ avgInputTokens: -5 }))).ok).toBe(false);
    expect(parseIntakeOutput(output(rawLine({ avgInputTokens: 0 }))).ok).toBe(false);
    expect(parseIntakeOutput(output(rawLine({ avgOutputTokens: -1 }))).ok).toBe(false);
    expect(parseIntakeOutput(output(rawLine({ requestsPerMonth: 0 }))).ok).toBe(false);
  });

  it("rejects shares outside 0 to 1", () => {
    expect(parseIntakeOutput(output(rawLine({ cacheablePrefixShare: 1.5 }))).ok).toBe(false);
    expect(parseIntakeOutput(output(rawLine({ batchableShare: -0.1 }))).ok).toBe(false);
  });

  it("rejects numbers given as strings", () => {
    expect(parseIntakeOutput(output(rawLine({ requestsPerMonth: "40000" }))).ok).toBe(false);
  });

  it("rounds fractional token counts instead of failing", () => {
    const result = parseIntakeOutput(output(rawLine({ avgInputTokens: 1500.6 })));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.lines[0]?.avgInputTokens).toBe(1501);
  });

  it("drops unknown or duplicate names from inferred", () => {
    const result = parseIntakeOutput(
      output(rawLine({ inferred: ["quality", "quality", "color", "modelId"] })),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.lines[0]?.inferred).toEqual(["quality", "modelId"]);
  });

  it("defaults a missing inferred list to empty", () => {
    const line = rawLine();
    delete (line as { inferred?: unknown }).inferred;
    const result = parseIntakeOutput(output(line));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.lines[0]?.inferred).toEqual([]);
  });
});
