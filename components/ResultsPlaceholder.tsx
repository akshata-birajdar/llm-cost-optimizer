"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { getModel, MODELS } from "@/data/models";
import { analyseWorkload } from "@/lib/engine";
import type { WorkloadResult } from "@/lib/engine";
import {
  getSavedWorkloadServerSnapshot,
  getSavedWorkloadSnapshot,
} from "@/lib/storage";
import { TIERS } from "@/lib/tiers";
import type { Workload } from "@/lib/types";

type Analysis =
  | { ok: true; result: WorkloadResult }
  | { ok: false; message: string };

const USD = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

function subscribeNoop(): () => void {
  return () => {};
}

function analyse(workload: Workload): Analysis {
  try {
    return { ok: true, result: analyseWorkload(workload, MODELS, TIERS) };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error.";
    return { ok: false, message };
  }
}

/** Plain-text results. The designed page with a chart comes in Step 7. */
export function ResultsPlaceholder() {
  const saved = useSyncExternalStore(
    subscribeNoop,
    getSavedWorkloadSnapshot,
    getSavedWorkloadServerSnapshot,
  );

  if (saved.status === "pending") {
    return (
      <p role="status" className="mt-6 text-zinc-600">
        Loading…
      </p>
    );
  }

  if (saved.status === "empty") {
    return (
      <p className="mt-6">
        No saved workload found.{" "}
        <Link href="/" className="font-medium text-blue-700 underline">
          Go back and enter one
        </Link>
        .
      </p>
    );
  }

  const analysis = analyse(saved.workload);
  if (!analysis.ok) {
    return (
      <div className="mt-6" role="alert">
        <p>We could not calculate this workload: {analysis.message}</p>
        <p className="mt-2">
          <Link href="/" className="font-medium text-blue-700 underline">
            Back to the form
          </Link>
        </p>
      </div>
    );
  }

  const { result } = analysis;
  return (
    <div className="mt-6 flex flex-col gap-4">
      <ul className="list-disc pl-5">
        <li>Current monthly: {USD.format(result.currentMonthly)}</li>
        <li>Optimised monthly: {USD.format(result.optimisedMonthly)}</li>
        <li>Annual savings: {USD.format(result.annualSavings)}</li>
        <li>Already efficient: {result.alreadyEfficient ? "yes" : "no"}</li>
      </ul>
      <h2 className="text-xl font-semibold">Per line</h2>
      <ol className="list-decimal pl-5">
        {saved.workload.map((line, index) => {
          const lineResult = result.lines[index];
          const current = getModel(line.modelId)?.displayName ?? line.modelId;
          return (
            <li key={line.id}>
              {current} → {lineResult?.recommendedModelId ?? "no recommendation"}
              {lineResult ? ` (${lineResult.reason})` : ""}
            </li>
          );
        })}
      </ol>
      <p>
        <Link href="/" className="font-medium text-blue-700 underline">
          Edit workload
        </Link>
      </p>
    </div>
  );
}
