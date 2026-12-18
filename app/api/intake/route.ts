
import { NextResponse } from "next/server";
import { getModel } from "@/data/models";
import { estimateCostUsd, worstCaseCostUsd } from "@/lib/intake/cost";
import {
  createInMemoryGuards,
  createUpstashGuards,
  resolveDailyBudget,
  type IntakeGuards,
} from "@/lib/intake/guards";
import { callGemini } from "@/lib/intake/llm";
import { MAX_INPUT_CHARS } from "@/lib/intake/prompt";
import { runIntake, type IntakeFailure } from "@/lib/intake/run";

export const maxDuration = 15;

const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const MAX_BODY_CHARS = MAX_INPUT_CHARS * 2 + 200;

const STATUS: Record<IntakeFailure, number> = {
  empty: 400,
  too_long: 413,
  disabled: 503,
  rate_limited: 429,
  budget: 503,
  timeout: 504,
  invalid: 502,
  error: 502,
};

let devGuards: IntakeGuards | undefined;

function selectGuards(): IntakeGuards | null {
  const redisGuards = createUpstashGuards();

  if (redisGuards) return redisGuards;

  // Local development only. Production without Redis stays disabled.
  if (process.env.NODE_ENV === "development") {
    devGuards ??= createInMemoryGuards(
      resolveDailyBudget(process.env.DAILY_LLM_BUDGET_USD),
    );

    return devGuards;
  }

  return null;
}

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();

  return first || request.headers.get("x-real-ip") || "unknown";
}

function json(body: unknown, status: number): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request): Promise<NextResponse> {
  const raw = await request.text();

  if (raw.length > MAX_BODY_CHARS) {
    return json(
      {
        ok: false,
        reason: "too_long",
        message: "That request is too large.",
      },
      413,
    );
  }

  let text = "";

  try {
    const body: unknown = JSON.parse(raw);

    if (
      body &&
      typeof body === "object" &&
      "text" in body &&
      typeof body.text === "string"
    ) {
      text = body.text;
    }
  } catch {
    // Falls through to the empty result below.
  }

  const apiKey = process.env.GEMINI_API_KEY;
  const modelId = process.env.GEMINI_MODEL || DEFAULT_MODEL;
  const model = getModel(modelId);

  const result = await runIntake(
    { text, ip: clientIp(request) },
    {
      callLlm: apiKey
        ? (value, signal) =>
            callGemini(value, {
              apiKey,
              model: modelId,
              signal,
            })
        : null,

      guards: selectGuards(),

      reserveUsd: (value) =>
        worstCaseCostUsd(value, modelId),

      costUsd: (inputTokens, outputTokens) =>
        estimateCostUsd(inputTokens, outputTokens, model),
    },
  );

  return json(result, result.ok ? 200 : STATUS[result.reason]);
}
