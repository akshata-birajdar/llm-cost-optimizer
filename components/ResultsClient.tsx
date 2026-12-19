"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { MODELS } from "@/data/models";
import { ResultsView } from "@/components/ResultsView";
import { SaveShare } from "@/components/SaveShare";
import { analyseWorkload } from "@/lib/engine";
import { buildResultsViewModel, type ResultsViewModel } from "@/lib/results";
import {
  getSavedWorkloadServerSnapshot,
  getSavedWorkloadSnapshot,
} from "@/lib/storage";
import { TIERS } from "@/lib/tiers";
import type { Workload } from "@/lib/types";

type Analysis =
  | { ok: true; viewModel: ResultsViewModel }
  | { ok: false; message: string };

function subscribeNoop(): () => void {
  return () => {};
}

function analyse(workload: Workload): Analysis {
  try {
    const result = analyseWorkload(workload, MODELS, TIERS);
    return { ok: true, viewModel: buildResultsViewModel(workload, result) };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error.";
    return { ok: false, message };
  }
}

function Message({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">
        Your LLM cost report
      </h1>
      {children}
    </div>
  );
}

/** Reads the workload saved on this device and shows the full report. */
export function ResultsClient() {
  const saved = useSyncExternalStore(
    subscribeNoop,
    getSavedWorkloadSnapshot,
    getSavedWorkloadServerSnapshot,
  );

  if (saved.status === "pending") {
    return (
      <Message>
        <p role="status" className="text-zinc-700">
          Loading your report…
        </p>
      </Message>
    );
  }

  if (saved.status === "empty") {
    return (
      <Message>
        <p className="text-zinc-800">
          We could not find a saved workload on this device.{" "}
          <Link href="/" className="font-medium text-emerald-800 underline underline-offset-4">
            Describe your workload
          </Link>{" "}
          to see your report.
        </p>
      </Message>
    );
  }

  const analysis = analyse(saved.workload);
  if (!analysis.ok) {
    return (
      <Message>
        <div role="alert" className="text-zinc-800">
          <p>We could not calculate this workload: {analysis.message}</p>
          <p className="mt-2">
            <Link href="/" className="font-medium text-emerald-800 underline underline-offset-4">
              Back to the form
            </Link>
          </p>
        </div>
      </Message>
    );
  }

  return (
    <ResultsView
      viewModel={analysis.viewModel}
      mode="private"
      capture={<SaveShare workload={saved.workload} band={analysis.viewModel.band} />}
    />
  );
}
