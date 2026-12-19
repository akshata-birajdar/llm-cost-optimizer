import { describe, expect, it } from "vitest";
import { parseLead } from "@/lib/leads";

const base = { reportId: "AbCdEfGh_-12", email: "  Dev@Example.com " };

describe("lead validation", () => {
  it("accepts a minimal lead and normalises the email", () => {
    const result = parseLead(base);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.email).toBe("dev@example.com");
      expect(result.data.kind).toBe("report");
      expect(result.data.wantsCall).toBe(false);
    }
  });

  it("rejects an invalid email with a readable message", () => {
    const result = parseLead({ ...base, email: "not-an-email" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues[0]).toMatch(/valid email/i);
  });

  it("rejects a malformed report id", () => {
    expect(parseLead({ ...base, reportId: "../etc/passwd" }).ok).toBe(false);
  });

  it("rejects an unknown spend band and over-long company names", () => {
    expect(parseLead({ ...base, spendBand: "a_lot" }).ok).toBe(false);
    expect(parseLead({ ...base, company: "x".repeat(121) }).ok).toBe(false);
  });

  it("turns blank optional fields into undefined", () => {
    const result = parseLead({ ...base, company: "  ", role: "" });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.company).toBeUndefined();
      expect(result.data.role).toBeUndefined();
    }
  });
});
