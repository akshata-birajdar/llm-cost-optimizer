import { MODELS } from "@/data/models";
import {
  COMMITTED_DISCOUNT,
  EFFICIENT_USD_THRESHOLD,
  ROUTING_EASY_SHARE,
  topOptions,
  type LeverSavings,
  type TopOption,
  type WorkloadResult,
} from "@/lib/engine";
import {
  humaniseReason,
  qualityLabel,
  replaceModelIds,
  taskLabel,
} from "@/lib/format";
import { meetsRequirement, TIERS, type TierEntry } from "@/lib/tiers";
import type { ModelInfo, Workload, WorkloadLine } from "@/lib/types";

/** Savings above this many dollars a month put Meterline front and centre. */
export const HIGH_SAVINGS_USD = 1000;

export const BENCHMARK_URL = "https://artificialanalysis.ai/leaderboards/models";
export const BENCHMARK_VERSION = "Artificial Analysis Intelligence Index v5";

export type ResultsBand = "high" | "mid" | "low";

export interface LeverRow {
  key: keyof LeverSavings;
  label: string;
  description: string;
  saving: number;
  /** Bar width, 0..100, relative to the largest lever. */
  widthPercent: number;
}

export interface LineViewModel {
  id: string;
  title: string;
  taskLabel: string;
  qualityLabel: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  currentModelId: string;
  currentModelName: string;
  recommendedModelId: string;
  recommendedModelName: string;
  changesModel: boolean;
  baseline: number;
  finalCost: number;
  savings: number;
  reason: string;
  qualityNote: string;
  /** True when the benchmark has no score for the current model on this task. */
  currentModelUnscored: boolean;
  options: TopOption[];
}

export interface ResultsViewModel {
  headline: {
    currentMonthly: number;
    optimisedMonthly: number;
    monthlySavings: number;
    annualSavings: number;
    /** 0..1 */
    savingsPercent: number;
  };
  band: ResultsBand;
  levers: LeverRow[];
  leverTotals: LeverSavings;
  lines: LineViewModel[];
  hasUnscoredLine: boolean;
  assumptions: {
    routingShare: number;
    committedDiscount: number;
    pricesCheckedDate: string;
    benchmarkVersion: string;
    benchmarkUrl: string;
  };
}

const LEVER_INFO: Record<keyof LeverSavings, { label: string; description: string }> = {
  downgrade: {
    label: "Downgrade",
    description: "Move to a cheaper model that still meets your quality bar.",
  },
  routing: {
    label: "Routing",
    description: "Send easy requests to a small model and keep the rest where they are.",
  },
  caching: {
    label: "Prompt caching",
    description: "Pay the cheaper cached rate for the repeated prefix.",
  },
  batch: {
    label: "Batch pricing",
    description: "Run the traffic that can wait 24 hours at batch prices.",
  },
  committed: {
    label: "Committed capacity",
    description: "A flat 20% off the remaining list price (Meterline assumption).",
  },
};

const LEVER_ORDER: readonly (keyof LeverSavings)[] = [
  "downgrade",
  "routing",
  "caching",
  "batch",
  "committed",
];

function sumLevers(result: WorkloadResult): LeverSavings {
  const totals: LeverSavings = {
    downgrade: 0,
    routing: 0,
    caching: 0,
    batch: 0,
    committed: 0,
  };
  for (const line of result.lines) {
    for (const key of LEVER_ORDER) {
      totals[key] += line.leverSavings[key];
    }
  }
  return totals;
}

function bandFor(result: WorkloadResult): ResultsBand {
  if (result.monthlySavings > HIGH_SAVINGS_USD) return "high";
  if (result.monthlySavings < EFFICIENT_USD_THRESHOLD || result.alreadyEfficient) {
    return "low";
  }
  return "mid";
}

function tierFor(
  modelId: string,
  task: WorkloadLine["taskType"],
  tiers: readonly TierEntry[],
) {
  return tiers.find((entry) => entry.modelId === modelId && entry.taskType === task)
    ?.tier;
}

function qualityNoteFor(
  line: WorkloadLine,
  modelId: string,
  name: string,
  tiers: readonly TierEntry[],
): string {
  const tier = tierFor(modelId, line.taskType, tiers);
  const task = taskLabel(line.taskType).toLowerCase();
  const requirement = qualityLabel(line.quality);
  if (tier === undefined) {
    return `We have no quality score for ${name} on ${task}, so we cannot confirm it meets your "${requirement}" requirement.`;
  }
  if (meetsRequirement(tier, line.quality)) {
    return `Meets your "${requirement}" requirement for ${task} (quality tier ${tier} of 4).`;
  }
  return `${name} is rated tier ${tier} of 4 for ${task}, below your "${requirement}" requirement. No cheaper model in our catalog meets it, so we did not change models.`;
}

function newestCheckedDate(models: readonly ModelInfo[]): string {
  let newest = "";
  for (const model of models) {
    if (model.checkedDate > newest) newest = model.checkedDate;
  }
  return newest;
}

/** Turn an engine result into everything the results page needs to show. */
export function buildResultsViewModel(
  workload: Workload,
  result: WorkloadResult,
  models: readonly ModelInfo[] = MODELS,
  tiers: readonly TierEntry[] = TIERS,
): ResultsViewModel {
  const leverTotals = sumLevers(result);
  const maxLever = Math.max(...LEVER_ORDER.map((key) => leverTotals[key]), 0);

  const levers: LeverRow[] = LEVER_ORDER.map((key) => {
    const saving = leverTotals[key];
    const raw = maxLever > 0 ? (saving / maxLever) * 100 : 0;
    return {
      key,
      label: LEVER_INFO[key].label,
      description: LEVER_INFO[key].description,
      saving,
      widthPercent: saving > 0 ? Math.max(raw, 2) : 0,
    };
  });

  const lines: LineViewModel[] = [];
  workload.forEach((line, index) => {
    const lineResult = result.lines[index];
    if (!lineResult) return;
    const current = models.find((model) => model.id === line.modelId);
    const recommended = models.find(
      (model) => model.id === lineResult.recommendedModelId,
    );
    const currentName = current?.displayName ?? line.modelId;
    const recommendedName = recommended?.displayName ?? lineResult.recommendedModelId;
    lines.push({
      id: line.id,
      title: `Line ${index + 1}`,
      taskLabel: taskLabel(line.taskType),
      qualityLabel: qualityLabel(line.quality),
      requestsPerMonth: line.requestsPerMonth,
      avgInputTokens: line.avgInputTokens,
      avgOutputTokens: line.avgOutputTokens,
      currentModelId: line.modelId,
      currentModelName: currentName,
      recommendedModelId: lineResult.recommendedModelId,
      recommendedModelName: recommendedName,
      changesModel: lineResult.recommendedModelId !== line.modelId,
      baseline: lineResult.baseline,
      finalCost: lineResult.finalCost,
      savings: lineResult.baseline - lineResult.finalCost,
      reason: humaniseReason(lineResult.reason),
      qualityNote: qualityNoteFor(line, lineResult.recommendedModelId, recommendedName, tiers),
      currentModelUnscored: tierFor(line.modelId, line.taskType, tiers) === undefined,
      options: topOptions(line, models, tiers, 3).map((option) => ({
        ...option,
        tradeoff: replaceModelIds(option.tradeoff),
      })),
    });
  });

  return {
    headline: {
      currentMonthly: result.currentMonthly,
      optimisedMonthly: result.optimisedMonthly,
      monthlySavings: result.monthlySavings,
      annualSavings: result.annualSavings,
      savingsPercent:
        result.currentMonthly > 0 ? result.monthlySavings / result.currentMonthly : 0,
    },
    band: bandFor(result),
    levers,
    leverTotals,
    lines,
    hasUnscoredLine: lines.some((line) => line.currentModelUnscored),
    assumptions: {
      routingShare: ROUTING_EASY_SHARE,
      committedDiscount: COMMITTED_DISCOUNT,
      pricesCheckedDate: newestCheckedDate(models),
      benchmarkVersion: BENCHMARK_VERSION,
      benchmarkUrl: BENCHMARK_URL,
    },
  };
}
