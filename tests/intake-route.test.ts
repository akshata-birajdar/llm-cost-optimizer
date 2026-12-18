
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/intake/route";

const TOOL_INPUT = {
  lines: [
    {
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 40_000,
      avgInputTokens: 3000,
      avgOutputTokens: 300,
      taskType: "chat",
      quality: "good_enough",
      cacheablePrefixShare: 0.5,
      batchableShare: 0,
      inferred: ["modelId", "avgInputTokens", "avgOutputTokens"],
    },
  ],
};

function geminiReply(output: unknown, status = 200): Response {
  return new Response(
    JSON.stringify({
      candidates: [
        {
          content: {
            parts: [{ text: JSON.stringify(output) }],
          },
          finishReason: "STOP",
        },
      ],
      usageMetadata: {
        promptTokenCount: 1200,
        candidatesTokenCount: 150,
      },
    }),
    { status, headers: { "content-type": "application/json" } },
  );
}

let ipCounter = 0;

function post(body: unknown): Promise<Response> {
  ipCounter += 1;

  return POST(
    new Request("http://localhost/api/intake", {
      method: "POST",
      headers: { "x-forwarded-for": `10.0.0.${ipCounter}` },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

describe("POST /api/intake", () => {
  beforeEach(() => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("GEMINI_API_KEY", "test-key-123");
    vi.stubEnv("GEMINI_MODEL", "gemini-3.5-flash-lite");
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("calls Gemini with structured JSON output and returns validated lines", async () => {
    const fetchMock = vi.fn(async () => geminiReply(TOOL_INPUT));
    vi.stubGlobal("fetch", fetchMock);

    const response = await post({
      text: "40k chats a month on GPT-4-class models",
    });

    const body = (await response.json()) as {
      ok: boolean;
      lines: { modelId: string }[];
    };

    expect(response.status).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.lines[0]?.modelId).toBe("gpt-6.3-astra");

    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];

    expect(url).toContain(
      "/v1beta/models/gemini-3.5-flash-lite:generateContent",
    );
    expect(url).toContain("key=test-key-123");

    const sent = JSON.parse(String(init.body)) as {
      systemInstruction: { parts: { text: string }[] };
      contents: { parts: { text: string }[] }[];
      generationConfig: {
        maxOutputTokens: number;
        responseMimeType: string;
        responseSchema: { type: string };
      };
    };

    expect(sent.generationConfig.maxOutputTokens).toBeLessThanOrEqual(1200);
    expect(sent.generationConfig.responseMimeType).toBe("application/json");
    expect(sent.generationConfig.responseSchema.type).toBe("object");
    expect(sent.contents[0]?.parts[0]?.text).toContain(
      "<workload_description>",
    );
    expect(sent.systemInstruction.parts[0]?.text).toContain(
      "structured workload lines",
    );
  });

  it("never echoes the API key in a response", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => geminiReply(TOOL_INPUT)));

    const response = await post({ text: "a chat bot" });

    expect(await response.text()).not.toContain("test-key-123");
  });

  it("returns 503 and never calls Gemini when no key is set", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");

    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await post({ text: "a chat bot" });

    expect(response.status).toBe(503);
    expect(((await response.json()) as { reason: string }).reason).toBe(
      "disabled",
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("fails closed in production when Redis is not configured", async () => {
    vi.stubEnv("NODE_ENV", "production");

    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await post({ text: "a chat bot" });

    expect(response.status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("falls back with 502 when Gemini returns an HTTP error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("boom", { status: 500 })),
    );

    const response = await post({ text: "a chat bot" });

    expect(response.status).toBe(502);
    expect(((await response.json()) as { ok: boolean }).ok).toBe(false);
  });

  it("falls back with 502 when Gemini returns invalid workload data", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        geminiReply({
          lines: [
            {
              ...TOOL_INPUT.lines[0],
              avgInputTokens: -10,
            },
          ],
        }),
      ),
    );

    const response = await post({ text: "a chat bot" });

    expect(response.status).toBe(502);
    expect(((await response.json()) as { reason: string }).reason).toBe(
      "invalid",
    );
  });

  it("rejects an oversized body before doing anything else", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await post({ text: "x".repeat(20_000) });

    expect(response.status).toBe(413);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns 400 for a missing or malformed body", async () => {
    vi.stubGlobal("fetch", vi.fn());

    expect((await post("not json")).status).toBe(400);
    expect((await post({ nope: 1 })).status).toBe(400);
  });
});
