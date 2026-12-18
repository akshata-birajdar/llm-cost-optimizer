import {
  LLM_TIMEOUT_MS,
  MAX_INPUT_CHARS,
} from "@/lib/intake/prompt";
import { LlmError, type LlmCallResult } from "@/lib/intake/llm";
import type { IntakeGuards } from "@/lib/intake/guards";
import { parseIntakeOutput } from "@/lib/intake/schema";
import type { WorkloadLine } from "@/lib/types";

export type IntakeFailure =
  | "empty"
  | "too_long"
  | "disabled"
  | "rate_limited"
  | "budget"
  | "timeout"
  | "invalid"
  | "error";

export type IntakeResult =
  | { ok: true; lines: WorkloadLine[] }
  | { ok: false; reason: IntakeFailure; message: string };

export interface IntakeDeps {
  /** Null when no LLM key is configured. */
  callLlm: ((text: string, signal: AbortSignal) => Promise<LlmCallResult>) | null;
  /** Null when no spend or rate store is available. The endpoint then fails closed. */
  guards: IntakeGuards | null;
  /** Upper bound on the cost of one call, reserved before it is sent. */
  reserveUsd: (text: string) => number;
  /** Real cost from token usage. */
  costUsd: (inputTokens: number, outputTokens: number) => number;
  timeoutMs?: number;
}

const MESSAGES: Record<IntakeFailure, string> = {
  empty: "Describe your workload first, or fill in the form below.",
  too_long: `That is too long. The limit is ${MAX_INPUT_CHARS} characters. Shorten it, or use the form below.`,
  disabled: "The AI helper is switched off right now. The form below works the same way.",
  rate_limited:
    "You have used the AI helper a few times this hour. Please use the form below, or try again later.",
  budget:
    "The AI helper has reached its daily limit. Please use the form below. It works without AI.",
  timeout: "The AI helper took too long. Try again, or use the form below.",
  invalid:
    "The AI helper's answer did not pass our checks, so we did not use it. Please fill in the form below.",
  error: "The AI helper is unavailable right now. Please use the form below.",
};

function fail(reason: IntakeFailure): IntakeResult {
  return { ok: false, reason, message: MESSAGES[reason] };
}

async function withTimeout<T>(
  run: (signal: AbortSignal) => Promise<T>,
  ms: number,
): Promise<T> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new LlmError("timeout", "The AI request timed out."));
    }, ms);
  });
  try {
    return await Promise.race([run(controller.signal), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Turn a description into workload lines. Every failure path returns a typed
 * reason so the page can fall back to the manual form. Order matters: cheap
 * checks first, spend is reserved before the call, and nothing unvalidated is returned.
 */
export async function runIntake(
  input: { text: string; ip: string },
  deps: IntakeDeps,
): Promise<IntakeResult> {
  const text = input.text.trim();
  if (text.length === 0) return fail("empty");
  if (text.length > MAX_INPUT_CHARS) return fail("too_long");

  // Fail closed: without a key, or without a way to limit spend, do not call the LLM.
  if (!deps.callLlm || !deps.guards) return fail("disabled");
  const { guards } = deps;

  let reserved = 0;
  try {
    if (!(await guards.allowRequest(input.ip))) return fail("rate_limited");
    reserved = deps.reserveUsd(text);
    if (!(await guards.reserveBudget(reserved))) return fail("budget");
  } catch {
    return fail("error");
  }

  let result: LlmCallResult;
  try {
    result = await withTimeout((signal) => deps.callLlm!(text, signal), deps.timeoutMs ?? LLM_TIMEOUT_MS);
  } catch (error) {
    console.error("[intake]", error);
    // The reservation stays: a timed-out request may still have been billed.
    if (error instanceof LlmError && error.kind === "timeout") return fail("timeout");
    return fail("error");
  }

  try {
    await guards.settleBudget(reserved, deps.costUsd(result.inputTokens, result.outputTokens));
  } catch {
    // Keep the reservation if settling fails: the cap errs on the safe side.
  }

  const parsed = parseIntakeOutput(result.output);
  if (!parsed.ok) return fail("invalid");
  return { ok: true, lines: parsed.lines };
}
