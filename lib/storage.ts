import { parseWorkload } from "@/lib/schema";
import type { Workload } from "@/lib/types";

const STORAGE_KEY = "llm-cost-optimizer:workload:v1";

export type SavedWorkloadView =
  | { status: "pending" }
  | { status: "empty" }
  | { status: "ready"; workload: Workload };

const PENDING_VIEW: SavedWorkloadView = { status: "pending" };

let cachedRaw: string | null | undefined;
let cachedView: SavedWorkloadView = PENDING_VIEW;

/** Read a previously saved workload, or null when missing or invalid. */
export function loadWorkload(): Workload | null {
  try {
    if (typeof window === "undefined") {
      return null;
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    const result = parseWorkload(parsed);
    return result.ok ? result.data : null;
  } catch {
    return null;
  }
}

/** Persist a workload on this device. Does nothing when storage is unavailable. */
export function saveWorkload(workload: Workload): void {
  try {
    const raw = JSON.stringify(workload);
    window.localStorage.setItem(STORAGE_KEY, raw);
    cachedRaw = raw;
    cachedView = { status: "ready", workload };
  } catch {
    // Storage can be unavailable in private mode or when cookies are blocked.
  }
}

/** Remove the saved workload from this device. */
export function clearWorkload(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage can be unavailable.
  }
  cachedRaw = null;
  cachedView = { status: "empty" };
}

/** Server snapshot: storage has not been read yet. */
export function getSavedWorkloadServerSnapshot(): SavedWorkloadView {
  return PENDING_VIEW;
}

/**
 * Client snapshot of localStorage.
 * Returns the same object until the stored text changes, so subscribers do not loop.
 */
export function getSavedWorkloadSnapshot(): SavedWorkloadView {
  if (typeof window === "undefined") {
    return PENDING_VIEW;
  }
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    raw = null;
  }
  if (cachedRaw === raw && cachedView.status !== "pending") {
    return cachedView;
  }
  cachedRaw = raw;
  const workload = loadWorkload();
  cachedView = workload ? { status: "ready", workload } : { status: "empty" };
  return cachedView;
}
