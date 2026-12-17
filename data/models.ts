import type { ModelInfo } from "@/lib/types";

// RULE: every number comes from the official pricing page in pricingUrl.
// Mirror each entry in PRICING_SOURCES.md. Checked 2026-12-16.
// Simplifications: short-context standard rates, cache-write cost is not
// modelled by the engine, DeepSeek uses off-peak rates.

const CHECKED = "2026-12-16";
const OPENAI_URL = "https://developers.openai.com/api/docs/pricing";
const ANTHROPIC_URL = "https://platform.claude.com/docs/en/about-claude/pricing";
const GEMINI_URL = "https://ai.google.dev/gemini-api/docs/pricing";
const MISTRAL_URL = "https://docs.mistral.ai/inference/pricing";
const DEEPSEEK_URL = "https://api-docs.deepseek.com/quick_start/pricing/";
const GROQ_URL = "https://console.groq.com/docs/models";

export const MODELS: ModelInfo[] = [
  // OpenAI
  { id: "gpt-6.3-astra", provider: "openai", displayName: "GPT-6.3 Astra", modelClass: "flagship",
    inputPerMTok: 8, outputPerMTok: 40, cacheWritePerMTok: 10, cacheReadPerMTok: 0.4,
    batchDiscount: 0.5, pricingUrl: OPENAI_URL, checkedDate: CHECKED },
  { id: "gpt-6.2-sol", provider: "openai", displayName: "GPT-6.2 Sol", modelClass: "mid",
    inputPerMTok: 2, outputPerMTok: 10, cacheWritePerMTok: 2.5, cacheReadPerMTok: 0.1,
    batchDiscount: 0.5, pricingUrl: OPENAI_URL, checkedDate: CHECKED },
  { id: "gpt-6.1-terra", provider: "openai", displayName: "GPT-6.1 Terra", modelClass: "mid",
    inputPerMTok: 1, outputPerMTok: 5, cacheWritePerMTok: 1.25, cacheReadPerMTok: 0.05,
    batchDiscount: 0.5, pricingUrl: OPENAI_URL, checkedDate: CHECKED },
  { id: "gpt-6-luna", provider: "openai", displayName: "GPT-6 Luna", modelClass: "small",
    inputPerMTok: 0.1, outputPerMTok: 0.5, cacheWritePerMTok: 0.125, cacheReadPerMTok: 0.01,
    batchDiscount: 0.5, pricingUrl: OPENAI_URL, checkedDate: CHECKED },

  // Anthropic
  { id: "claude-fable-5-2", provider: "anthropic", displayName: "Claude Fable 5.2", modelClass: "flagship",
    inputPerMTok: 8, outputPerMTok: 40, cacheWritePerMTok: 10, cacheReadPerMTok: 0.2,
    batchDiscount: 0.5, pricingUrl: ANTHROPIC_URL, checkedDate: CHECKED },
  { id: "claude-opus-5-5", provider: "anthropic", displayName: "Claude Opus 5.5", modelClass: "flagship",
    inputPerMTok: 4, outputPerMTok: 20, cacheWritePerMTok: 5, cacheReadPerMTok: 0.2,
    batchDiscount: 0.5, pricingUrl: ANTHROPIC_URL, checkedDate: CHECKED },
  { id: "claude-sonnet-5-5", provider: "anthropic", displayName: "Claude Sonnet 5.5", modelClass: "mid",
    inputPerMTok: 2, outputPerMTok: 10, cacheWritePerMTok: 2.5, cacheReadPerMTok: 0.1,
    batchDiscount: 0.5, pricingUrl: ANTHROPIC_URL, checkedDate: CHECKED },
  { id: "claude-haiku-5-5", provider: "anthropic", displayName: "Claude Haiku 5.5", modelClass: "small",
    inputPerMTok: 0.1, outputPerMTok: 0.5, cacheWritePerMTok: 0.125, cacheReadPerMTok: 0.01,
    batchDiscount: 0.5, pricingUrl: ANTHROPIC_URL, checkedDate: CHECKED },

  // Google Gemini
  { id: "gemini-4-carbon", provider: "google", displayName: "Gemini 4 Carbon", modelClass: "flagship",
    inputPerMTok: 4, outputPerMTok: 20, cacheWritePerMTok: null, cacheReadPerMTok: 0.2,
    batchDiscount: 0.5, pricingUrl: GEMINI_URL, checkedDate: CHECKED },
  { id: "gemini-4-neon", provider: "google", displayName: "Gemini 4 Neon", modelClass: "mid",
    inputPerMTok: 3, outputPerMTok: 15, cacheWritePerMTok: null, cacheReadPerMTok: 0.15,
    batchDiscount: 0.5, pricingUrl: GEMINI_URL, checkedDate: CHECKED },
    { id: "gemini-3.5-flash-lite", provider: "google", displayName: "Gemini 3.5 Flash-Lite", modelClass: "small",
      inputPerMTok: 0.3, outputPerMTok: 2.5, cacheWritePerMTok: null, cacheReadPerMTok: 0.03,
      batchDiscount: 0.5, pricingUrl: GEMINI_URL, checkedDate: "2026-12-17" },
  // Mistral
  { id: "mistral-large-4", provider: "mistral", displayName: "Mistral Large 4", modelClass: "flagship",
    inputPerMTok: 0.7, outputPerMTok: 2.1, cacheWritePerMTok: null, cacheReadPerMTok: 0.07,
    batchDiscount: 0.5, pricingUrl: MISTRAL_URL, checkedDate: CHECKED },
  { id: "mistral-small-4", provider: "mistral", displayName: "Mistral Small 4", modelClass: "mid",
    inputPerMTok: 0.15, outputPerMTok: 0.6, cacheWritePerMTok: null, cacheReadPerMTok: 0.015,
    batchDiscount: 0.5, pricingUrl: MISTRAL_URL, checkedDate: CHECKED },
  { id: "ministral-3-3b", provider: "mistral", displayName: "Ministral 3 3B", modelClass: "small",
    inputPerMTok: 0.1, outputPerMTok: 0.1, cacheWritePerMTok: null, cacheReadPerMTok: 0.01,
    batchDiscount: 0.5, pricingUrl: MISTRAL_URL, checkedDate: CHECKED },

  // DeepSeek (two models only; off-peak rates)
  { id: "deepseek-v4-pro", provider: "deepseek", displayName: "DeepSeek V4 Pro", modelClass: "flagship",
    inputPerMTok: 0.66, outputPerMTok: 1.98, cacheWritePerMTok: null, cacheReadPerMTok: 0.022,
    batchDiscount: null, pricingUrl: DEEPSEEK_URL, checkedDate: CHECKED },
  { id: "deepseek-flash", provider: "deepseek", displayName: "DeepSeek V4.1 Flash", modelClass: "small",
    inputPerMTok: 0.15, outputPerMTok: 0.6, cacheWritePerMTok: null, cacheReadPerMTok: 0.003,
    batchDiscount: null, pricingUrl: DEEPSEEK_URL, checkedDate: CHECKED },

  // Groq (open-weight, hosted): only two models have public prices
  { id: "groq-gpt-oss-120b", provider: "groq", displayName: "GPT-OSS 120B (Groq)", modelClass: "flagship",
    inputPerMTok: 0.33, outputPerMTok: 0.71, cacheWritePerMTok: null, cacheReadPerMTok: 0.165,
    batchDiscount: 0.5, pricingUrl: GROQ_URL, checkedDate: CHECKED },
  { id: "groq-gpt-oss-20b", provider: "groq", displayName: "GPT-OSS 20B (Groq)", modelClass: "small",
    inputPerMTok: 0.17, outputPerMTok: 0.36, cacheWritePerMTok: null, cacheReadPerMTok: 0.085,
    batchDiscount: 0.5, pricingUrl: GROQ_URL, checkedDate: CHECKED },
];

export function getModel(id: string): ModelInfo | undefined {
  return MODELS.find((m) => m.id === id);
}