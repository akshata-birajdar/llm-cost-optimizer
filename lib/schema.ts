import { getModel, MODELS } from "@/data/models";
import type {
  QualityRequirement,
  TaskType,
  Workload,
  WorkloadLine,
} from "@/lib/types";
import { z } from "zod";

const TASK_TYPES = [
  "chat",
  "classification_extraction",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic",
] as const satisfies readonly TaskType[];

const QUALITIES = [
  "frontier",
  "good_enough",
  "cheapest",
] as const satisfies readonly QualityRequirement[];

export const taskTypeSchema = z.enum(TASK_TYPES, "Choose a task type.");

export const qualityRequirementSchema = z.enum(
  QUALITIES,
  "Choose a quality requirement.",
);

const shareSchema = z
  .number("Enter a share from 0 to 1.")
  .min(0, "Share must be at least 0.")
  .max(1, "Share must be at most 1.");

export const workloadLineSchema = z.object({
  id: z.string().min(1, "Enter a line id."),
  modelId: z.string().refine((id) => getModel(id) !== undefined, {
    message: "Choose a model from the catalog.",
  }),
  requestsPerMonth: z
    .int("Enter a whole number of requests.")
    .min(1, "Requests per month must be at least 1.")
    .max(1_000_000_000, "Requests per month must be at most 1,000,000,000."),
  avgInputTokens: z
    .int("Enter a whole number of input tokens.")
    .min(1, "Average input tokens must be at least 1.")
    .max(2_000_000, "Average input tokens must be at most 2,000,000."),
  avgOutputTokens: z
    .int("Enter a whole number of output tokens.")
    .min(0, "Average output tokens must be at least 0.")
    .max(2_000_000, "Average output tokens must be at most 2,000,000."),
  taskType: taskTypeSchema,
  quality: qualityRequirementSchema,
  cacheablePrefixShare: shareSchema,
  batchableShare: shareSchema,
  inferred: z.array(z.string()).optional(),
});

export const workloadSchema = z
  .array(workloadLineSchema)
  .min(1, "Add at least one workload line.")
  .max(10, "A workload can include at most 10 lines.");

export type ParseWorkloadResult =
  | { ok: true; data: Workload }
  | { ok: false; issues: string[] };

/** Validate an unknown payload into a workload, or return readable messages. */
export function parseWorkload(input: unknown): ParseWorkloadResult {
  const parsed = workloadSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, issues: formatIssues(parsed.error.issues) };
  }
  return { ok: true, data: parsed.data };
}

/** First failing message for each top-level field, for inline form errors. */
export function fieldErrors(line: unknown): Partial<Record<string, string>> {
  const parsed = workloadLineSchema.safeParse(line);
  if (parsed.success) {
    return {};
  }
  const errors: Partial<Record<string, string>> = {};
  for (const issue of parsed.error.issues) {
    const key = issue.path[0];
    if (typeof key !== "string" || errors[key] !== undefined) {
      continue;
    }
    errors[key] = issue.message;
  }
  return errors;
}

/** A new blank line with catalog defaults and a unique id. */
export function emptyLine(): WorkloadLine {
  const firstOpenAi = MODELS.find((model) => model.provider === "openai");
  const model = firstOpenAi ?? MODELS[0];
  if (!model) {
    throw new Error("Model catalog is empty.");
  }
  return {
    id: uniqueId(),
    modelId: model.id,
    requestsPerMonth: 10000,
    avgInputTokens: 1000,
    avgOutputTokens: 300,
    taskType: "chat",
    quality: "good_enough",
    cacheablePrefixShare: 0,
    batchableShare: 0,
  };
}

function formatIssues(
  issues: ReadonlyArray<{ path: ReadonlyArray<PropertyKey>; message: string }>,
): string[] {
  return issues.map((issue) => {
    const path = issue.path.map((part) => String(part)).join(".");
    return path ? `${path}: ${issue.message}` : issue.message;
  });
}

function uniqueId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `line-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}
