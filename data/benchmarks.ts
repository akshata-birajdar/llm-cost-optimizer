import { MODELS } from "@/data/models";

const SOURCE_URL = "https://artificialanalysis.ai/leaderboards/models";
const UNSCORED_NOTE = "No Artificial Analysis Intelligence Index v5 score found; excluded from recommendations";
const SCORED_NOTE = "AA Intelligence Index v5, max effort, checked 2026-12-16";

/** v5 scores read from the Artificial Analysis leaderboard. Unlisted models stay null. */
const AA_INDEX_BY_ID: Readonly<Record<string, number>> = {
  "claude-fable-5-2": 65,
  "gpt-6.3-astra": 64,
  "gemini-4-neon": 62,
  "gemini-4-carbon": 60,
  "claude-opus-5-5": 59,
  "gpt-6.2-sol": 57,
  "claude-sonnet-5-5": 55,
  "gpt-6.1-terra": 51,
  "claude-haiku-5-5": 37, // one other v5 report says 36
  "deepseek-flash": 32,
  "gpt-6-luna": 28,
  "mistral-large-4": 25, // was 38 under index v4.3.2
};

export const BASE_SCORES: {
  modelId: string;
  aaIndex: number | null;
  sourceUrl: string;
  note?: string;
}[] = MODELS.map((model) => {
  const aaIndex = AA_INDEX_BY_ID[model.id] ?? null;
  return {
    modelId: model.id,
    aaIndex,
    sourceUrl: SOURCE_URL,
    note: aaIndex === null ? UNSCORED_NOTE : SCORED_NOTE,
  };
});