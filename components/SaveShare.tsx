"use client";

import { useState, type FormEvent } from "react";
import { SPEND_BANDS, SPEND_BAND_LABELS } from "@/lib/leads";
import type { Workload } from "@/lib/types";

type Band = "high" | "mid" | "low";
type Status =
  | { state: "idle" }
  | { state: "busy" }
  | { state: "error"; message: string }
  | { state: "done"; emailSent: boolean };

interface Props {
  workload: Workload;
  band: Band;
}

const field =
  "min-h-11 w-full rounded-lg border border-zinc-400 bg-white px-3 py-2 text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700";

async function post<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await response.json().catch(() => null)) as T | null;
  if (!data) throw new Error("Something went wrong. Please try again.");
  return data;
}

type ReportReply = { ok: true; id: string; url: string } | { ok: false; message: string };
type LeadReply = { ok: true; emailSent: boolean } | { ok: false; message: string };

/** Shown after the user has seen results: share link first, email second. */
export function SaveShare({ workload, band }: Props) {
  const [report, setReport] = useState<{ id: string; url: string } | null>(null);
  const [status, setStatus] = useState<Status>({ state: "idle" });
  const [copied, setCopied] = useState(false);
  const alertMode = band === "low";

  async function ensureReport(): Promise<{ id: string; url: string }> {
    if (report) return report;
    const reply = await post<ReportReply>("/api/reports", { workload });
    if (!reply.ok) throw new Error(reply.message);
    const saved = { id: reply.id, url: reply.url };
    setReport(saved);
    return saved;
  }

  async function createLink() {
    setStatus({ state: "busy" });
    try {
      await ensureReport();
      setStatus({ state: "idle" });
    } catch (error) {
      setStatus({ state: "error", message: error instanceof Error ? error.message : "Try again." });
    }
  }

  async function copyLink() {
    if (!report) return;
    try {
      await navigator.clipboard.writeText(report.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setStatus({ state: "error", message: "Copy failed. Select the link and copy it manually." });
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "");
    setStatus({ state: "busy" });
    try {
      const saved = await ensureReport();
      const reply = await post<LeadReply>("/api/leads", {
        reportId: saved.id,
        email: text("email"),
        company: text("company"),
        role: text("role"),
        spendBand: text("spendBand") || undefined,
        kind: alertMode ? "price_alert" : "report",
        wantsCall: form.get("wantsCall") === "on",
        website: text("website"),
      });
      if (!reply.ok) throw new Error(reply.message);
      setStatus({ state: "done", emailSent: reply.emailSent });
    } catch (error) {
      setStatus({ state: "error", message: error instanceof Error ? error.message : "Try again." });
    }
  }

  const busy = status.state === "busy";

  return (
    <section aria-labelledby="save-heading" className="flex flex-col gap-6 rounded-2xl border border-zinc-200 p-5 md:p-6">
      <div>
        <h2 id="save-heading" className="text-xl font-semibold text-zinc-900">
          {alertMode ? "Tell me when prices drop for my stack" : "Save this report and share it"}
        </h2>
        <p className="mt-1 text-zinc-700">
          {alertMode
            ? "We will email you when prices change for the models in this report."
            : "Get a link to this report by email, or share the public version. Your email and company are never shown on it."}
        </p>
      </div>

      <div className="flex flex-col gap-3">
        {report ? (
          <div className="flex flex-wrap items-center gap-3">
            <input
              readOnly
              aria-label="Public report link"
              value={report.url}
              onFocus={(event) => event.currentTarget.select()}
              className={`${field} flex-1`}
            />
            <button
              type="button"
              onClick={copyLink}
              className="min-h-11 rounded-lg bg-zinc-900 px-5 py-2 font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            >
              {copied ? "Copied" : "Copy link"}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={createLink}
            disabled={busy}
            className="min-h-11 w-fit rounded-lg border border-zinc-900 px-5 py-2 font-semibold text-zinc-900 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            Create a shareable link
          </button>
        )}
      </div>

      {status.state === "done" ? (
        <p role="status" className="rounded-lg bg-emerald-50 p-4 text-emerald-950">
          {status.emailSent
            ? "Done. Check your inbox for the link."
            : "Saved. We could not send the email just now, but your report link is above."}
        </p>
      ) : (
        <form onSubmit={submit} className="grid gap-4 md:grid-cols-2" noValidate>
          <div className="md:col-span-2">
            <label htmlFor="lead-email" className="mb-1 block font-medium text-zinc-900">
              Email
            </label>
            <input id="lead-email" name="email" type="email" required autoComplete="email" className={field} />
          </div>
          <div>
            <label htmlFor="lead-company" className="mb-1 block font-medium text-zinc-900">
              Company <span className="font-normal text-zinc-600">(optional)</span>
            </label>
            <input id="lead-company" name="company" type="text" maxLength={120} autoComplete="organization" className={field} />
          </div>
          <div>
            <label htmlFor="lead-role" className="mb-1 block font-medium text-zinc-900">
              Role <span className="font-normal text-zinc-600">(optional)</span>
            </label>
            <input id="lead-role" name="role" type="text" maxLength={80} autoComplete="organization-title" className={field} />
          </div>
          <div className="md:col-span-2">
            <label htmlFor="lead-spend" className="mb-1 block font-medium text-zinc-900">
              Monthly LLM spend <span className="font-normal text-zinc-600">(optional)</span>
            </label>
            <select id="lead-spend" name="spendBand" defaultValue="" className={field}>
              <option value="">Prefer not to say</option>
              {SPEND_BANDS.map((value) => (
                <option key={value} value={value}>
                  {SPEND_BAND_LABELS[value]}
                </option>
              ))}
            </select>
          </div>
          {band === "high" ? (
            <label className="flex items-start gap-3 md:col-span-2">
              <input type="checkbox" name="wantsCall" className="mt-1 size-5" />
              <span className="text-zinc-900">I would like a call with Meterline about capturing these savings.</span>
            </label>
          ) : null}
          {/* Honeypot: hidden from people and assistive tech. */}
          <div aria-hidden="true" className="absolute -left-[9999px]">
            <label htmlFor="lead-website">Website</label>
            <input id="lead-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={busy}
              className="min-h-11 rounded-lg bg-emerald-700 px-6 py-2 font-semibold text-white disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-900"
            >
              {busy ? "Saving…" : alertMode ? "Notify me" : "Email me the report"}
            </button>
          </div>
        </form>
      )}

      {status.state === "error" ? (
        <p role="alert" className="text-red-800">
          {status.message}
        </p>
      ) : null}
    </section>
  );
}
