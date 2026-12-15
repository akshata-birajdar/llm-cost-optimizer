import {
  COMMITTED_DISCOUNT,
  EFFICIENT_PCT_THRESHOLD,
  EFFICIENT_USD_THRESHOLD,
  ROUTING_EASY_SHARE,
} from "@/lib/engine/constants";
import { meetsRequirement, type TierEntry } from "@/lib/tiers";
import type {
  ModelInfo,
  QualityRequirement,
  QualityTier,
  TaskType,
  WorkloadLine,
} from "@/lib/types";

/** Levers that change list price inside effectiveCost. */
export interface EffectiveCostOptions {
  /** Price the cacheable prefix at the cache-read rate when the model supports it. */
  caching?: boolean;
  /** Apply the model's batch discount to the batchable share of requests. */
  batch?: boolean;
}

/** USD cost after each lever, in lever order. */
export interface CostSteps {
  downgrade: number;
  routing: number;
  caching: number;
  batch: number;
  committed: number;
}

/** USD saved by each lever. Each value is >= 0. */
export interface LeverSavings {
  downgrade: number;
  routing: number;
  caching: number;
  batch: number;
  committed: number;
}

/** Priced result for one workload line. */
export interface LineResult {
  /** Monthly list-price cost of the line on its current model. */
  baseline: number;
  /** Monthly cost after each lever, in application order. */
  costAfterEachStep: CostSteps;
  /** Savings of each lever versus the cost entering that step. */
  leverSavings: LeverSavings;
  /** Monthly cost after every applied lever. */
  finalCost: number;
  /** Model that should carry this line after downgrade. */
  recommendedModelId: string;
  /** One sentence describing the recommendation. */
  reason: string;
}

/** One qualifying model ranked for a line. */
export interface TopOption {
  model: ModelInfo;
  /** Monthly list-price cost of running the whole line on this model. */
  baselineCost: number;
  tier: QualityTier;
  /** Deterministic comparison against the line's current model. */
  tradeoff: string;
}

/** Rolled-up cost of every line in a workload. */
export interface WorkloadResult {
  lines: LineResult[];
  /** Sum of line baselines, USD per month. */
  currentMonthly: number;
  /** Sum of line final costs, USD per month. */
  optimisedMonthly: number;
  /** currentMonthly minus optimisedMonthly, USD per month. */
  monthlySavings: number;
  /** monthlySavings times 12, USD per year. */
  annualSavings: number;
  /** True when savings are under 5% of current spend or under $50 per month. */
  alreadyEfficient: boolean;
}

interface WeightedModel {
  model: ModelInfo;
  share: number;
}

/** Monthly list-price cost of a line on one model, in USD. */
export function baselineCost(line: WorkloadLine, model: ModelInfo): number {
  return (
    (line.requestsPerMonth *
      (line.avgInputTokens * model.inputPerMTok +
        line.avgOutputTokens * model.outputPerMTok)) /
    1e6
  );
}

/**
 * Monthly cost with optional caching and batch levers.
 * Cache writes are charged once per prefix refresh in real pricing.
 * Ignoring write cost is a simplification: only the cache-read rate is applied.
 */
export function effectiveCost(
  line: WorkloadLine,
  model: ModelInfo,
  opts: EffectiveCostOptions,
): number {
  const cacheRead = model.cacheReadPerMTok;
  const cacheableShare =
    opts.caching === true && cacheRead !== null ? line.cacheablePrefixShare : 0;
  const cacheReadRate = cacheRead ?? model.inputPerMTok;
  const inputCost =
    line.avgInputTokens *
    ((1 - cacheableShare) * model.inputPerMTok + cacheableShare * cacheReadRate);

  const batchDiscount = model.batchDiscount;
  const batchShare =
    opts.batch === true && batchDiscount !== null ? line.batchableShare : 0;
  const batchFactor = 1 - batchShare * (batchDiscount ?? 0);

  return (
    ((line.requestsPerMonth *
      (inputCost + line.avgOutputTokens * model.outputPerMTok)) /
      1e6) *
    batchFactor
  );
}

/** Cheapest model that has a tier for this task and meets the line's quality bar. */
export function cheapestQualifying(
  line: WorkloadLine,
  models: readonly ModelInfo[],
  tiers: readonly TierEntry[],
): ModelInfo | undefined {
  let best: ModelInfo | undefined;
  let bestCost = Number.POSITIVE_INFINITY;

  for (const model of models) {
    const tier = lookupTier(model.id, line.taskType, tiers);
    if (tier === undefined || !meetsRequirement(tier, line.quality)) {
      continue;
    }
    const cost = baselineCost(line, model);
    if (cost < bestCost) {
      best = model;
      bestCost = cost;
    }
  }

  return best;
}

/**
 * Qualifying models sorted by list price, cheapest first.
 * `tradeoff` compares each option with the line's current model.
 */
export function topOptions(
  line: WorkloadLine,
  models: readonly ModelInfo[],
  tiers: readonly TierEntry[],
  n = 3,
): TopOption[] {
  const current = findModel(models, line.modelId);
  const currentTier = lookupTier(line.modelId, line.taskType, tiers);
  const currentCost = current ? baselineCost(line, current) : undefined;
  const options: TopOption[] = [];

  for (const model of models) {
    const tier = lookupTier(model.id, line.taskType, tiers);
    if (tier === undefined || !meetsRequirement(tier, line.quality)) {
      continue;
    }
    const cost = baselineCost(line, model);
    options.push({
      model,
      baselineCost: cost,
      tier,
      tradeoff: tradeoffText(tier, cost, currentTier, currentCost),
    });
  }

  options.sort(
    (left, right) =>
      left.baselineCost - right.baselineCost ||
      left.model.id.localeCompare(right.model.id),
  );

  return options.slice(0, n);
}

/**
 * Apply downgrade, routing, caching, batch, then the committed-use discount.
 * Routing runs only when quality is not frontier: the easy share goes to the
 * cheapest model at tier 2 or higher for this task, and only when that blend
 * is cheaper than leaving every request on the downgrade target.
 */
export function analyseLine(
  line: WorkloadLine,
  models: readonly ModelInfo[],
  tiers: readonly TierEntry[],
): LineResult {
  const current = findModel(models, line.modelId);
  if (!current) {
    throw new Error(`Unknown model: ${line.modelId}`);
  }

  const baseline = baselineCost(line, current);
  const cheapest = cheapestQualifying(line, models, tiers);
  const cheapestCost =
    cheapest === undefined ? undefined : baselineCost(line, cheapest);
  const target =
    cheapest !== undefined &&
    cheapestCost !== undefined &&
    cheapestCost < baseline
      ? cheapest
      : current;

  let cost = baselineCost(line, target);
  const downgradeSaved = baseline - cost;

  const smallModel = routingSmallModel(line, models, tiers);
  const routing = routeTraffic(line, target, smallModel, cost);
  const routingSaved = cost - routing.cost;
  cost = routing.cost;

  const cachedCost = blendedEffective(line, routing.parts, { caching: true });
  const caching = keepIfCheaper(cost, cachedCost);
  const cachingSaved = caching.saved;
  cost = caching.cost;

  const batchedCost = blendedEffective(line, routing.parts, {
    caching: caching.applied,
    batch: true,
  });
  const batch = keepIfCheaper(cost, batchedCost);
  const batchSaved = batch.saved;
  cost = batch.cost;

  const committedCost = cost * (1 - COMMITTED_DISCOUNT);
  const committed = keepIfCheaper(cost, committedCost);
  const finalCost = committed.cost;
  const currentTier = lookupTier(current.id, line.taskType, tiers);

  return {
    baseline,
    costAfterEachStep: {
      downgrade: baseline - downgradeSaved,
      routing: baseline - downgradeSaved - routingSaved,
      caching: baseline - downgradeSaved - routingSaved - cachingSaved,
      batch:
        baseline - downgradeSaved - routingSaved - cachingSaved - batchSaved,
      committed: finalCost,
    },
    leverSavings: {
      downgrade: downgradeSaved,
      routing: routingSaved,
      caching: cachingSaved,
      batch: batchSaved,
      committed: committed.saved,
    },
    finalCost,
    recommendedModelId: target.id,
    reason: buildReason({
      currentId: current.id,
      targetId: target.id,
      quality: line.quality,
      stayedBecauseQualifying:
        current.id === target.id &&
        currentTier !== undefined &&
        meetsRequirement(currentTier, line.quality),
      routingToId: routing.applied ? smallModel?.id : undefined,
      extraLevers: extraLeverNames(
        caching.applied,
        batch.applied,
        committed.saved > 0,
      ),
    }),
  };
}

/** Price every line and roll the monthly totals up. */
export function analyseWorkload(
  lines: readonly WorkloadLine[],
  models: readonly ModelInfo[],
  tiers: readonly TierEntry[],
): WorkloadResult {
  const results = lines.map((line) => analyseLine(line, models, tiers));
  const currentMonthly = sum(results.map((line) => line.baseline));
  const optimisedMonthly = sum(results.map((line) => line.finalCost));
  const monthlySavings = currentMonthly - optimisedMonthly;

  return {
    lines: results,
    currentMonthly,
    optimisedMonthly,
    monthlySavings,
    annualSavings: monthlySavings * 12,
    alreadyEfficient:
      monthlySavings < currentMonthly * EFFICIENT_PCT_THRESHOLD ||
      monthlySavings < EFFICIENT_USD_THRESHOLD,
  };
}

function lookupTier(
  modelId: string,
  taskType: TaskType,
  tiers: readonly TierEntry[],
): QualityTier | undefined {
  return tiers.find(
    (entry) => entry.modelId === modelId && entry.taskType === taskType,
  )?.tier;
}

function findModel(
  models: readonly ModelInfo[],
  modelId: string,
): ModelInfo | undefined {
  return models.find((model) => model.id === modelId);
}

/**
 * Cheapest model at tier 2 or higher for this task.
 * Line quality is ignored: easy traffic may use a weaker model than the line requires.
 */
function routingSmallModel(
  line: WorkloadLine,
  models: readonly ModelInfo[],
  tiers: readonly TierEntry[],
): ModelInfo | undefined {
  let best: ModelInfo | undefined;
  let bestCost = Number.POSITIVE_INFINITY;

  for (const model of models) {
    const tier = lookupTier(model.id, line.taskType, tiers);
    if (tier === undefined || tier < 2) {
      continue;
    }
    const cost = baselineCost(line, model);
    if (cost < bestCost) {
      best = model;
      bestCost = cost;
    }
  }

  return best;
}

/**
 * Blend ROUTING_EASY_SHARE of requests onto the routing small model and leave the rest on the target.
 * Applies only when quality is not frontier, the small model is cheaper than the target, and the blend costs less.
 */
function routeTraffic(
  line: WorkloadLine,
  target: ModelInfo,
  smallModel: ModelInfo | undefined,
  costOnTarget: number,
): { parts: WeightedModel[]; cost: number; applied: boolean } {
  const stay: { parts: WeightedModel[]; cost: number; applied: boolean } = {
    parts: [{ model: target, share: 1 }],
    cost: costOnTarget,
    applied: false,
  };

  if (line.quality === "frontier" || !smallModel) {
    return stay;
  }

  const smallCost = baselineCost(line, smallModel);
  if (smallCost >= costOnTarget) {
    return stay;
  }

  const blended =
    (1 - ROUTING_EASY_SHARE) * costOnTarget + ROUTING_EASY_SHARE * smallCost;

  if (blended < costOnTarget) {
    return {
      parts: [
        { model: target, share: 1 - ROUTING_EASY_SHARE },
        { model: smallModel, share: ROUTING_EASY_SHARE },
      ],
      cost: blended,
      applied: true,
    };
  }

  return stay;
}

function blendedEffective(
  line: WorkloadLine,
  parts: readonly WeightedModel[],
  opts: EffectiveCostOptions,
): number {
  let total = 0;
  for (const part of parts) {
    total += part.share * effectiveCost(line, part.model, opts);
  }
  return total;
}

function keepIfCheaper(
  cost: number,
  candidate: number,
): { cost: number; saved: number; applied: boolean } {
  if (candidate < cost) {
    return { cost: candidate, saved: cost - candidate, applied: true };
  }
  return { cost, saved: 0, applied: false };
}

function tradeoffText(
  tier: QualityTier,
  cost: number,
  currentTier: QualityTier | undefined,
  currentCost: number | undefined,
): string {
  if (currentTier === undefined || currentCost === undefined) {
    return `qualifies at tier ${tier}`;
  }

  const price =
    cost < currentCost ? "lower" : cost > currentCost ? "higher" : "same";

  if (tier === currentTier) {
    return price === "same" ? "same tier, same price" : `same tier, ${price} price`;
  }

  const steps = Math.abs(tier - currentTier);
  const lower = tier < currentTier;
  const tierLabel =
    steps === 1
      ? `one tier ${lower ? "lower" : "higher"}`
      : `${steps} tiers ${lower ? "lower" : "higher"}`;

  if (lower && price === "lower") {
    return `cheaper but ${tierLabel} than your current model`;
  }
  if (!lower && price === "lower") {
    return `${tierLabel} and cheaper than your current model`;
  }
  if (price === "higher") {
    return `${tierLabel} than your current model at a higher price`;
  }
  return `${tierLabel} than your current model at the same price`;
}

function extraLeverNames(
  caching: boolean,
  batch: boolean,
  committed: boolean,
): string[] {
  const names: string[] = [];
  if (caching) {
    names.push("caching");
  }
  if (batch) {
    names.push("batch pricing");
  }
  if (committed) {
    names.push("the committed-use discount");
  }
  return names;
}

function buildReason(input: {
  currentId: string;
  targetId: string;
  quality: QualityRequirement;
  stayedBecauseQualifying: boolean;
  routingToId: string | undefined;
  extraLevers: readonly string[];
}): string {
  const head =
    input.currentId === input.targetId
      ? input.stayedBecauseQualifying
        ? `Stay on ${input.targetId}, which already meets the ${input.quality} bar at the lowest list price`
        : `Stay on ${input.targetId}, because no qualifying model has a lower list price`
      : `Move from ${input.currentId} to ${input.targetId}, the cheapest model that meets the ${input.quality} bar`;

  const clauses = [head];
  if (input.routingToId) {
    clauses.push(
      `route ${Math.round(ROUTING_EASY_SHARE * 100)}% of requests to ${input.routingToId}`,
    );
  }
  if (input.extraLevers.length > 0) {
    clauses.push(`then apply ${joinAnd(input.extraLevers)}`);
  }
  return `${clauses.join(", ")}.`;
}

function joinAnd(items: readonly string[]): string {
  if (items.length <= 1) {
    return items[0] ?? "";
  }
  if (items.length === 2) {
    return `${items[0]} and ${items[1]}`;
  }
  return `${items.slice(0, -1).join(", ")}, and ${items.at(-1)}`;
}

function sum(values: readonly number[]): number {
  let total = 0;
  for (const value of values) {
    total += value;
  }
  return total;
}
