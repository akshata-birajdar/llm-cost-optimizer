import { describe, expect, it } from "vitest";
import { isReportId, newReportId } from "@/lib/ids";

describe("report ids", () => {
  it("generates 12 URL-safe characters that pass validation", () => {
    for (let i = 0; i < 50; i++) {
      const id = newReportId();
      expect(id).toHaveLength(12);
      expect(isReportId(id)).toBe(true);
    }
  });

  it("does not repeat across many ids", () => {
    const ids = new Set(Array.from({ length: 1000 }, () => newReportId()));
    expect(ids.size).toBe(1000);
  });

  it("rejects ids that could escape a query or path", () => {
    for (const bad of ["", "short", "has space 12", "a/b/c/d/e/f/g", "x".repeat(13), 12345, null]) {
      expect(isReportId(bad)).toBe(false);
    }
  });
});
