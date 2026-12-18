import { z } from "zod";
import { parseWorkload } from "@/lib/schema";
import type { WorkloadLine } from "@/lib/types";
import { INFERRABLE_FIELDS } from "@/lib/intake/prompt";

/** Loose shape check: right keys and primitive types. Values are checked later. */
const rawLineSchema = z.object({
  modelId: z.string(),
  requestsPerMonth: z.number(),
  avgInputTokens: z.number(),
  avgOutputTokens: z.number(),
  taskType: z.string(),
  quality: z.string(),
  cacheablePrefixShare: z.number(),
  batchableShare: z.number(),
  inferred: z.array(z.string()).optional(),
});

const rawOutputSchema = z.object({ lines: z.array(rawLineSchema) });

export type IntakeParseResult =
  | { ok: true; lines: WorkloadLine[] }
  | { ok: false; issues: string[] };

function newId(): string {
  return crypto.randomUUID();
}

function knownFields(names: readonly string[] | undefined): string[] {
  const allowed = new Set<string>(INFERRABLE_FIELDS);
  return [...new Set((names ?? []).filter((name) => allowed.has(name)))];
}

/**
 * Validate whatever the model returned. Accepts the parsed object or its JSON
 * text. Nothing reaches the form unless it passes the same schema as manual input.
 */
export function parseIntakeOutput(raw: unknown): IntakeParseResult {
  let value = raw;
  if (typeof raw === "string") {
    try {
      value = JSON.parse(raw);
    } catch {
      return { ok: false, issues: ["The AI response was not valid JSON."] };
    }
  }

  const shape = rawOutputSchema.safeParse(value);
  if (!shape.success) {
    return {
      ok: false,
      issues: shape.error.issues.map((issue) => {
        const path = issue.path.map(String).join(".");
        return path ? `${path}: ${issue.message}` : issue.message;
      }),
    };
  }

  const candidates = shape.data.lines.map((line) => ({
    id: newId(),
    modelId: line.modelId,
    requestsPerMonth: Math.round(line.requestsPerMonth),
    avgInputTokens: Math.round(line.avgInputTokens),
    avgOutputTokens: Math.round(line.avgOutputTokens),
    taskType: line.taskType,
    quality: line.quality,
    cacheablePrefixShare: line.cacheablePrefixShare,
    batchableShare: line.batchableShare,
    inferred: knownFields(line.inferred),
  }));

  const checked = parseWorkload(candidates);
  if (!checked.ok) {
    return { ok: false, issues: checked.issues };
  }
  return { ok: true, lines: checked.data };
}
