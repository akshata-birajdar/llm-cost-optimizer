import { BASE_SCORES } from "@/data/benchmarks";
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

/**
 * Map an Artificial Analysis index to a quality tier.
 * Cutoffs are judgment: >=58 is tier 4, >=45 is tier 3, >=30 is tier 2, otherwise 1.
 */
export function scoreToTier(score: number): QualityTier {
  if (score >= 58) return 4;
  if (score >= 45) return 3;
  if (score >= 30) return 2;
  return 1;
}

/** Points added to the base tier for a task. These shifts are judgment, not measurements. */
export const TASK_ADJUSTMENT: Record<TaskType, number> = {
  chat: 0,
  classification_extraction: 1,
  summarisation: 1,
  code_generation: 0,
  rag_qa: 0,
  agentic: -1,
};

const TASK_TYPES: readonly TaskType[] = [
  "chat",
  "classification_extraction",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic",
];

/**
 * Shift a base tier for a task, then clamp to 1..4.
 * A positive adjustment is capped at 3, so an uplift never creates tier 4.
 */
export function adjustTier(base: QualityTier, task: TaskType): QualityTier {
  const adjustment = TASK_ADJUSTMENT[task];
  const adjusted = clampTier(base + adjustment);
  if (adjustment > 0 && adjusted > 3) {
    return 3;
  }
  return adjusted;
}

// Every entry needs a public benchmark, leaderboard or provider docs URL. Mirror in MODEL_TIERS.md.
// Built from BASE_SCORES for each task. Models with no score are omitted.
export const TIERS: TierEntry[] = BASE_SCORES.flatMap((score) => {
  if (score.aaIndex === null) {
    return [];
  }
  const base = scoreToTier(score.aaIndex);
  return TASK_TYPES.map((taskType) => {
    const adjustment = TASK_ADJUSTMENT[taskType];
    const entry: TierEntry = {
      modelId: score.modelId,
      taskType,
      tier: adjustTier(base, taskType),
      sourceUrl: score.sourceUrl,
    };
    if (adjustment !== 0) {
      const signed = adjustment > 0 ? `+${adjustment}` : `${adjustment}`;
      entry.judgmentNote = `Task adjustment ${signed} from base tier ${base}.`;
    }
    return entry;
  });
});

/** Quality tier for a model on a task, or undefined when it has not been judged. */
export function getTier(
  modelId: string,
  taskType: TaskType,
): QualityTier | undefined {
  return TIERS.find(
    (entry) => entry.modelId === modelId && entry.taskType === taskType,
  )?.tier;
}

function clampTier(value: number): QualityTier {
  if (value <= 1) return 1;
  if (value >= 4) return 4;
  if (value <= 2) return 2;
  return 3;
}
