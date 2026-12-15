import type { QualityRequirement, QualityTier, TaskType } from "@/lib/types";

/** True when a model's quality tier satisfies the workload requirement. */
export function meetsRequirement(
  tier: QualityTier,
  req: QualityRequirement,
): boolean {
  switch (req) {
    case "frontier":
      return tier === 4;
    case "good_enough":
      return tier >= 3;
    case "cheapest":
      return tier >= 2;
  }
}

/** Quality score for one model on one task, backed by a public source. */
export interface TierEntry {
  /** ModelInfo.id this judgment applies to. */
  modelId: string;
  /** Task the tier was judged for. */
  taskType: TaskType;
  /** Relative quality: 4 = frontier, 1 = weak. */
  tier: QualityTier;
  /** Public benchmark, leaderboard, or provider docs URL. */
  sourceUrl: string;
  /** Short note on how the tier was judged. */
  judgmentNote?: string;
}

// Every entry needs a public benchmark, leaderboard or provider docs URL. Mirror in MODEL_TIERS.md.
export const TIERS: TierEntry[] = [];

/** Quality tier for a model on a task, or undefined when it has not been judged. */
export function getTier(
  modelId: string,
  taskType: TaskType,
): QualityTier | undefined {
  return TIERS.find(
    (entry) => entry.modelId === modelId && entry.taskType === taskType,
  )?.tier;
}
