import { z } from "zod";
import { isReportId } from "@/lib/ids";

export const SPEND_BANDS = ["under_100", "100_1k", "1k_10k", "over_10k"] as const;
export type SpendBand = (typeof SPEND_BANDS)[number];

export const SPEND_BAND_LABELS: Record<SpendBand, string> = {
  under_100: "Under $100 / month",
  "100_1k": "$100 – $1,000 / month",
  "1k_10k": "$1,000 – $10,000 / month",
  over_10k: "Over $10,000 / month",
};

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep this under ${max} characters.`)
    .transform((value) => (value === "" ? undefined : value))
    .optional();

export const leadSchema = z.object({
  reportId: z.string().refine(isReportId, "Invalid report."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254, "That email is too long.")
    .pipe(z.email("Enter a valid email address.")),
  company: optionalText(120),
  role: optionalText(80),
  spendBand: z.enum(SPEND_BANDS).optional(),
  kind: z.enum(["report", "price_alert"]).default("report"),
  wantsCall: z.boolean().default(false),
  /** Honeypot: real users never see or fill this. */
  website: z.string().max(200).optional(),
});

export type LeadInput = z.infer<typeof leadSchema>;

export type ParseLeadResult =
  | { ok: true; data: LeadInput }
  | { ok: false; issues: string[] };

export function parseLead(input: unknown): ParseLeadResult {
  const parsed = leadSchema.safeParse(input);
  if (parsed.success) return { ok: true, data: parsed.data };
  return { ok: false, issues: parsed.error.issues.map((issue) => issue.message) };
}
