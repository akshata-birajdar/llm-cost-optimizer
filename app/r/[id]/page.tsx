import { connection } from "next/server";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ResultsView } from "@/components/ResultsView";
import { formatUsd } from "@/lib/format";
import { getReport } from "@/lib/reports";
import { siteUrl } from "@/lib/site";

export const instant = false;

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const report = await getReport(id);
  const h = report?.result.headline;
  const title =
    h && h.monthlySavings >= 50
      ? `Found ${formatUsd(h.annualSavings)} a year in LLM savings`
      : "LLM cost report";
  const description =
    "See how this workload's LLM bill breaks down across models, caching, batch pricing and routing. Check your own in two minutes. Free, no login.";
  return {
    metadataBase: new URL(siteUrl()),
    title,
    description,
    openGraph: { title, description, type: "article", url: `/r/${id}` },
    twitter: { card: "summary_large_image", title, description },
    robots: { index: false, follow: true },
  };
}

export default async function PublicReportPage({ params }: Params) {
  await connection();
  const { id } = await params;
  const report = await getReport(id);
  if (!report) notFound();

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 bg-white px-4 py-10 text-zinc-900 md:px-6">
      <ResultsView
        viewModel={report.result}
        mode="public"
        capture={
          <div className="rounded-2xl bg-zinc-900 p-6 text-white md:p-8">
            <p className="text-2xl font-semibold">What would your stack save?</p>
            <p className="mt-2 max-w-2xl text-zinc-200">
              Describe your LLM workload in plain English and get your own
              report in about two minutes. Free, no login.
            </p>
            <Link
              href="/"
              className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-emerald-400 px-5 py-2 font-semibold text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Check my own spend
            </Link>
          </div>
        }
      />
    </main>
  );
}
