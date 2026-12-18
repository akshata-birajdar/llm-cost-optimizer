
import {
  buildSystemPrompt,
  INTAKE_RESPONSE_SCHEMA,
  MAX_OUTPUT_TOKENS,
  wrapUserText,
} from "@/lib/intake/prompt";

export interface LlmCallResult {
  /** Parsed JSON returned by Gemini, not yet validated by Zod. */
  output: unknown;
  inputTokens: number;
  outputTokens: number;
}

export type LlmErrorKind = "timeout" | "network" | "http" | "no_tool_output";

export class LlmError extends Error {
  constructor(
    readonly kind: LlmErrorKind,
    message: string,
  ) {
    super(message);
    this.name = "LlmError";
  }
}

interface GeminiOptions {
  apiKey: string;
  model: string;
  signal: AbortSignal;
}

function asNumber(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

/** Call Gemini with structured JSON output. */
export async function callGemini(
  text: string,
  options: GeminiOptions,
): Promise<LlmCallResult> {
  let response: Response;

  try {
    const url = new URL(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(options.model)}:generateContent`,
    );

    url.searchParams.set("key", options.apiKey);

    response = await fetch(url.toString(), {
      method: "POST",
      signal: options.signal,
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: buildSystemPrompt() }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: wrapUserText(text) }],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: MAX_OUTPUT_TOKENS,
          responseMimeType: "application/json",
          responseSchema: INTAKE_RESPONSE_SCHEMA,
        },
      }),
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new LlmError("timeout", "The AI request timed out.");
    }

    throw new LlmError("network", "The AI request could not be sent.");
  }

  if (!response.ok) {
    const detail = (await response.text().catch(() => "")).slice(0, 300);
    throw new LlmError(
      "http",
      `Gemini returned status ${response.status}: ${detail}`,
    );
  }

  let json: unknown;

  try {
    json = await response.json();
  } catch {
    throw new LlmError("no_tool_output", "Gemini returned invalid JSON.");
  }

  const body = json as {
    candidates?: {
      content?: {
        parts?: { text?: string }[];
      };
      finishReason?: string;
    }[];
    usageMetadata?: {
      promptTokenCount?: unknown;
      candidatesTokenCount?: unknown;
    };
  };

  const candidate = body.candidates?.[0];

  const responseText = candidate?.content?.parts
    ?.map((part) => part.text ?? "")
    .join("");

  if (!responseText) {
    throw new LlmError(
      "no_tool_output",
      "Gemini did not return a workload.",
    );
  }

  let output: unknown;

  try {
    output = JSON.parse(responseText);
  } catch {
    throw new LlmError(
      "no_tool_output",
      "Gemini returned invalid structured JSON.",
    );
  }

  return {
    output,
    inputTokens: asNumber(body.usageMetadata?.promptTokenCount),
    outputTokens: asNumber(body.usageMetadata?.candidatesTokenCount),
  };
}
