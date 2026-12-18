"use client";

import { useId, useState } from "react";
import { MAX_INPUT_CHARS } from "@/lib/intake/prompt";
import { parseWorkload } from "@/lib/schema";
import type { WorkloadLine } from "@/lib/types";

interface IntakeBoxProps {
  /** Called with validated lines to fill the form for review. */
  onApply: (lines: WorkloadLine[]) => void;
}

type Status =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "success"; count: number }
  | { kind: "error"; message: string };

const CLIENT_TIMEOUT_MS = 12_000;
const FALLBACK_MESSAGE =
  "The AI helper is unavailable right now. Please use the form below.";
const PLACEHOLDER =
  "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.";

/** Optional plain-English intake. The manual form below always works without it. */
export function IntakeBox({ onApply }: IntakeBoxProps) {
  const textId = useId();
  const helpId = useId();
  const [text, setText] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const loading = status.kind === "loading";

  async function handleFill(): Promise<void> {
    if (text.trim().length === 0) {
      setStatus({ kind: "error", message: "Describe your workload first, or fill in the form below." });
      return;
    }
    setStatus({ kind: "loading" });

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);
    try {
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text }),
        signal: controller.signal,
      });
      const body: unknown = await response.json().catch(() => null);
      const record = (body ?? {}) as { ok?: unknown; lines?: unknown; message?: unknown };

      if (record.ok === true) {
        // Validate again on the client: never trust a response blindly.
        const checked = parseWorkload(record.lines);
        if (checked.ok) {
          onApply(checked.data);
          setStatus({ kind: "success", count: checked.data.length });
          return;
        }
      }
      setStatus({
        kind: "error",
        message: typeof record.message === "string" ? record.message : FALLBACK_MESSAGE,
      });
    } catch {
      setStatus({ kind: "error", message: FALLBACK_MESSAGE });
    } finally {
      clearTimeout(timer);
    }
  }

  return (
    <section
      aria-labelledby={`${textId}-heading`}
      className="flex flex-col gap-3 rounded-xl border border-zinc-300 bg-zinc-50 p-4 md:p-5"
    >
      <h2 id={`${textId}-heading`} className="text-lg font-semibold text-zinc-900">
        Describe your workload in your own words
      </h2>
      <p id={helpId} className="text-sm text-zinc-700">
        Optional. We use AI to fill in the form below, then you review and edit every
        value before anything is calculated. Your description is sent to an AI provider
        to extract the fields and is not stored by us. The form works without it.
      </p>

      <label htmlFor={textId} className="text-sm font-medium text-zinc-900">
        Your workload
      </label>
      <textarea
        id={textId}
        value={text}
        onChange={(event) => setText(event.target.value)}
        maxLength={MAX_INPUT_CHARS}
        rows={4}
        placeholder={PLACEHOLDER}
        aria-describedby={helpId}
        className="w-full rounded-md border border-zinc-400 bg-white px-3 py-2 text-base text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
      />

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleFill}
          disabled={loading}
          className="min-h-11 rounded-md bg-zinc-900 px-4 py-2 text-base font-medium text-white hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Reading your description…" : "Fill the form for me"}
        </button>
        <span className="text-sm text-zinc-600">
          {text.length} / {MAX_INPUT_CHARS} characters
        </span>
      </div>

      <div aria-live="polite">
        {status.kind === "success" ? (
          <p className="rounded-md border border-emerald-700 bg-emerald-50 p-3 text-sm text-emerald-950">
            We filled in {status.count} {status.count === 1 ? "line" : "lines"} below,
            replacing what was there. Values marked &ldquo;Inferred&rdquo; are our best
            guess, so check them before you calculate.
          </p>
        ) : null}
        {status.kind === "error" ? (
          <p role="alert" className="rounded-md border border-amber-600 bg-amber-50 p-3 text-sm text-amber-950">
            {status.message}
          </p>
        ) : null}
      </div>
    </section>
  );
}
