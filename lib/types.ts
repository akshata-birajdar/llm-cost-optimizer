/** LLM vendor. */
export type Provider =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "groq";

/** Capability band within a provider's lineup. */
export type ModelClass = "flagship" | "mid" | "small";

/** Kind of work a request performs. */
export type TaskType =
  | "chat"
  | "classification_extraction"
  | "summarisation"
  | "code_generation"
  | "rag_qa"
  | "agentic";

/** How strict the quality bar is for a workload line. */
export type QualityRequirement = "frontier" | "good_enough" | "cheapest";

/** Relative quality score: 4 = frontier, 1 = weak. */
export type QualityTier = 1 | 2 | 3 | 4;

/** Published list price and caching terms for one model. */
export interface ModelInfo {
  /** Stable catalog id, unique across MODELS. */
  id: string;
  /** Vendor that serves this model. */
  provider: Provider;
  /** Human-readable name shown in the UI. */
  displayName: string;
  /** Capability band used for tier matching. */
  modelClass: ModelClass;
  /** USD charged per 1,000,000 input tokens. */
  inputPerMTok: number;
  /** USD charged per 1,000,000 output tokens. */
  outputPerMTok: number;
  /** USD per 1,000,000 cache-write tokens; null if there is no write charge or no caching. */
  cacheWritePerMTok: number | null;
  /** USD per 1,000,000 cache-read tokens; null if caching is unavailable. */
  cacheReadPerMTok: number | null;
  /** Fraction off list price for the batch API (0 to 1, e.g. 0.5); null if there is no batch API. */
  batchDiscount: number | null;
  /** Official pricing page used as the source for the numbers above. */
  pricingUrl: string;
  /** Date those prices were checked, as YYYY-MM-DD. */
  checkedDate: string;
}

/** One monthly usage line priced against a single model. */
export interface WorkloadLine {
  /** Unique id of this line within the workload. */
  id: string;
  /** ModelInfo.id this line is priced against. */
  modelId: string;
  /** Number of requests in a calendar month. */
  requestsPerMonth: number;
  /** Mean input tokens per request. */
  avgInputTokens: number;
  /** Mean output tokens per request. */
  avgOutputTokens: number;
  /** Kind of work this line performs. */
  taskType: TaskType;
  /** Minimum acceptable quality for this line. */
  quality: QualityRequirement;
  /** Share of input tokens that repeat as a cacheable prefix, from 0 to 1. */
  cacheablePrefixShare: number;
  /** Share of requests eligible for the batch API, from 0 to 1. */
  batchableShare: number;
  /** Names of fields filled by inference rather than entered by the user. */
  inferred?: string[];
}

/** Full set of workload lines to price together. */
export type Workload = WorkloadLine[];
