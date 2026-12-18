
import { getModel } from "@/data/models";
import {
  buildSystemPrompt,
  INTAKE_RESPONSE_SCHEMA,
  MAX_OUTPUT_TOKENS,
  wrapUserText,
} from "@/lib/intake/prompt";
import type { ModelInfo } from "@/lib/types";

/** Used when the configured model is not in the catalog. */
const FALLBACK_INPUT_PER_MTOK = 8;
const FALLBACK_OUTPUT_PER_MTOK = 40;

/** Dollar cost of one call at the model's list price. */
export function estimateCostUsd(
  inputTokens: number,
  outputTokens: number,
  model: ModelInfo | undefined,
): number {
  const input = model?.inputPerMTok ?? FALLBACK_INPUT_PER_MTOK;
  const output = model?.outputPerMTok ?? FALLBACK_OUTPUT_PER_MTOK;

  return (inputTokens * input + outputTokens * output) / 1e6;
}

/**
 * Upper bound for one call, reserved before the request is sent.
 * Uses a pessimistic 2.5 characters per token and the full output allowance.
 */
export function worstCaseCostUsd(
  text: string,
  modelId: string,
): number {
  const characters =
    buildSystemPrompt().length +
    JSON.stringify(INTAKE_RESPONSE_SCHEMA).length +
    wrapUserText(text).length;

  const inputTokens = Math.ceil(characters / 2.5);

  return estimateCostUsd(
    inputTokens,
    MAX_OUTPUT_TOKENS,
    getModel(modelId),
  );
}
