import { getModel, MODELS } from "@/data/models";
import type { QualityRequirement, TaskType } from "@/lib/types";

const USD_WHOLE = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const USD_CENTS = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Dollars with cents under $100 and whole dollars from $100 up. */
export function formatUsd(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return Math.round(Math.abs(safe)) >= 100
    ? USD_WHOLE.format(safe)
    : USD_CENTS.format(safe);
}

/** A price per 1M tokens, at least two decimals ("$8.00", "$0.015"). */
export function formatRate(perMTok: number): string {
  const trimmed = Number(perMTok.toFixed(3)).toString();
  const [whole, decimals = ""] = trimmed.split(".");
  return `$${whole}.${decimals.padEnd(2, "0")}`;
}

/** A 0..1 fraction as a whole-number percentage. */
export function formatPercent(fraction: number): string {
  const safe = Number.isFinite(fraction) ? fraction : 0;
  return `${Math.round(safe * 100)}%`;
}

/** Friendly model name, falling back to the raw id for unknown models. */
export function modelName(id: string): string {
  return getModel(id)?.displayName ?? id;
}

/** Swap every catalog model id inside a sentence for its display name. */
export function replaceModelIds(text: string): string {
  const models = [...MODELS].sort((a, b) => b.id.length - a.id.length);
  let result = text;
  for (const model of models) {
    result = result.split(model.id).join(model.displayName);
  }
  return result;
}

const TASK_LABELS: Record<TaskType, string> = {
  chat: "Chat",
  classification_extraction: "Classification / extraction",
  summarisation: "Summarisation",
  code_generation: "Code generation",
  rag_qa: "RAG / Q&A",
  agentic: "Agentic / multi-step",
};

const QUALITY_LABELS: Record<QualityRequirement, string> = {
  frontier: "Must stay frontier",
  good_enough: "Good enough is fine",
  cheapest: "Cheapest that works",
};

export function taskLabel(task: TaskType): string {
  return TASK_LABELS[task];
}

export function qualityLabel(quality: QualityRequirement): string {
  return QUALITY_LABELS[quality];
}

/**
 * Replace the raw quality keyword in an engine sentence ("meets the
 * good_enough bar") with the label the user chose.
 */
export function humaniseReason(text: string): string {
  return replaceModelIds(text).replace(
    /meets the (frontier|good_enough|cheapest) bar/g,
    (_match, quality: QualityRequirement) =>
      `meets your "${qualityLabel(quality)}" requirement`,
  );
}
