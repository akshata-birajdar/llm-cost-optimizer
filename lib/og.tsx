
import { ImageResponse } from "next/og";
import { connection } from "next/server";
import { formatPercent, formatUsd } from "@/lib/format";
import { getReport } from "@/lib/reports";

export const OG_SIZE = { width: 1200, height: 630 } as const;

/** Social card for a report: the annual savings figure is the hero. */
export async function renderOgImage(id: string): Promise<ImageResponse> {
  await connection();

  const report = await getReport(id);
  const h = report?.result.headline;
  const low = !h || h.monthlySavings < 50;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#18181b",
          color: "#fff",
          padding: 72,
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 32,
            color: "#6ee7b7",
            fontWeight: 700,
          }}
        >
          LLM Cost Optimizer
        </div>

        {h && !low ? (
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 36, color: "#d4d4d8" }}>
              Potential LLM savings
            </div>

            <div
              style={{
                display: "flex",
                fontSize: 150,
                fontWeight: 800,
                color: "#34d399",
                lineHeight: 1.05,
              }}
            >
              {formatUsd(h.annualSavings)}/yr
            </div>

            <div
              style={{
                display: "flex",
                fontSize: 36,
                color: "#e4e4e7",
                marginTop: 12,
              }}
            >
              {formatUsd(h.currentMonthly)}/mo →{" "}
              {formatUsd(h.optimisedMonthly)}/mo (
              {formatPercent(h.savingsPercent)} less)
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 88, fontWeight: 800 }}>
              {h ? "Already efficient" : "LLM cost report"}
            </div>

            <div
              style={{
                display: "flex",
                fontSize: 36,
                color: "#d4d4d8",
                marginTop: 12,
              }}
            >
              {h
                ? "No meaningful LLM savings found on today's prices."
                : "Find out what you overpay for LLM APIs."}
            </div>
          </div>
        )}

        <div style={{ display: "flex", fontSize: 28, color: "#a1a1aa" }}>
          Free · no login · check your own stack
        </div>
      </div>
    ),
    { ...OG_SIZE },
  );
}
