import "server-only";
import { MODELS } from "@/data/models";
import { analyseWorkload } from "@/lib/engine";
import { isReportId, newReportId } from "@/lib/ids";
import { buildResultsViewModel, type ResultsViewModel } from "@/lib/results";
import { getSupabase } from "@/lib/supabase/server";
import { TIERS } from "@/lib/tiers";
import type { Workload } from "@/lib/types";

export interface StoredReport {
  id: string;
  workload: Workload;
  result: ResultsViewModel;
  createdAt: string;
}

/**
 * Recompute on the server so a client can never store made-up savings, then
 * save a snapshot. Reports hold no email or company, so they are safe to
 * show publicly. Throws if storage is not configured or the insert fails.
 */
export async function saveReport(workload: Workload): Promise<string> {
  const db = getSupabase();
  if (!db) throw new Error("Storage is not configured.");
  const result = buildResultsViewModel(
    workload,
    analyseWorkload(workload, MODELS, TIERS),
  );
  const id = newReportId();
  const { error } = await db.from("reports").insert({ id, workload, result });
  if (error) throw new Error(error.message);
  return id;
}

export async function getReport(id: string): Promise<StoredReport | null> {
  if (!isReportId(id)) return null;
  const db = getSupabase();
  if (!db) return null;
  const { data, error } = await db
    .from("reports")
    .select("id, workload, result, created_at")
    .eq("id", id)
    .maybeSingle();
  if (error || !data) return null;
  return {
    id: data.id,
    workload: data.workload as Workload,
    result: data.result as ResultsViewModel,
    createdAt: data.created_at,
  };
}
