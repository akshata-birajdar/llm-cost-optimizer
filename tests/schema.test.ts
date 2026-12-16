import { describe, expect, it } from "vitest";
import { emptyLine, parseWorkload } from "@/lib/schema";

describe("parseWorkload", () => {
  it("accepts a valid line", () => {
    const result = parseWorkload([emptyLine()]);
    expect(result.ok).toBe(true);
  });

  it("rejects an unknown model id", () => {
    const result = parseWorkload([{ ...emptyLine(), modelId: "not-a-real-model" }]);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues.some((issue) => /model/i.test(issue))).toBe(true);
    }
  });

  it("rejects zero or negative input tokens", () => {
    expect(parseWorkload([{ ...emptyLine(), avgInputTokens: 0 }]).ok).toBe(false);
    expect(parseWorkload([{ ...emptyLine(), avgInputTokens: -5 }]).ok).toBe(false);
  });

  it("rejects a share above 1", () => {
    const result = parseWorkload([{ ...emptyLine(), cacheablePrefixShare: 1.01 }]);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues.some((issue) => /share/i.test(issue))).toBe(true);
    }
  });

  it("rejects an empty workload", () => {
    const result = parseWorkload([]);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues.length).toBeGreaterThan(0);
      expect(result.issues.every((issue) => issue.length > 0)).toBe(true);
    }
  });

  it("rejects 11 lines", () => {
    const lines = Array.from({ length: 11 }, () => emptyLine());
    const result = parseWorkload(lines);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues.some((issue) => /10/.test(issue))).toBe(true);
    }
  });

  it("returns readable issue strings", () => {
    const result = parseWorkload([{ ...emptyLine(), requestsPerMonth: 0 }]);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issues.every((issue) => /[A-Za-z]/.test(issue))).toBe(true);
      expect(result.issues.join(" ")).toContain("Requests per month");
    }
  });
});
