import Link from "next/link";
import {
  formatPercent,
  formatRate,
  formatUsd,
} from "@/lib/format";
import type {
  LeverRow,
  LineViewModel,
  ResultsViewModel,
} from "@/lib/results";

interface ResultsViewProps {
  viewModel: ResultsViewModel;
  /** "private" shows editing links; "public" is the shareable version. */
  mode: "private" | "public";
}

/** Presentational results page. It reads no storage, so any page can render it. */
export function ResultsView({ viewModel, mode }: ResultsViewProps) {
  const { headline } = viewModel;

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-2">
        {mode === "private" ? (
          <Link
            href="/"
            className="w-fit rounded text-sm font-medium text-zinc-700 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            ← Edit workload
          </Link>
        ) : null}
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 md:text-4xl">
          Your LLM cost report
        </h1>
        <p className="max-w-2xl text-lg text-zinc-700">
          What you spend today, what the same work would cost with the right
          model and pricing options, and where the savings come from.
        </p>
      </header>

      <section aria-labelledby="headline-heading">
        <h2 id="headline-heading" className="sr-only">
          Headline numbers
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard label="Current monthly spend" value={formatUsd(headline.currentMonthly)} />
          <StatCard
            label="Optimised monthly spend"
            value={formatUsd(headline.optimisedMonthly)}
          />
          <StatCard
            label="Potential annual savings"
            value={formatUsd(headline.annualSavings)}
            note={`${formatPercent(headline.savingsPercent)} less than today, about ${formatUsd(headline.monthlySavings)} a month`}
            highlight
          />
        </div>
      </section>

      <BandMessage viewModel={viewModel} />

      <section aria-labelledby="levers-heading" className="flex flex-col gap-4">
        <h2 id="levers-heading" className="text-2xl font-semibold text-zinc-900">
          Where the savings come from
        </h2>
        <p className="max-w-2xl text-zinc-700">
          Levers are applied in this order, each on the result of the one
          before, so nothing is counted twice.
        </p>
        <LeverChart levers={viewModel.levers} />
      </section>

      <section aria-labelledby="lines-heading" className="flex flex-col gap-6">
        <h2 id="lines-heading" className="text-2xl font-semibold text-zinc-900">
          Line by line
        </h2>
        {viewModel.lines.map((line) => (
          <LineCard key={line.id} line={line} />
        ))}
      </section>

      <HowWeCalculated viewModel={viewModel} />
    </div>
  );
}

function StatCard({
  label,
  value,
  note,
  highlight = false,
}: {
  label: string;
  value: string;
  note?: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={
        highlight
          ? "rounded-2xl bg-emerald-700 p-6 text-white"
          : "rounded-2xl border border-zinc-200 bg-zinc-50 p-6 text-zinc-900"
      }
    >
      <p className={highlight ? "text-sm font-medium text-emerald-50" : "text-sm font-medium text-zinc-600"}>
        {label}
      </p>
      <p className="mt-2 text-4xl font-semibold tracking-tight md:text-5xl">{value}</p>
      {note ? (
        <p className={highlight ? "mt-2 text-sm text-emerald-50" : "mt-2 text-sm text-zinc-600"}>
          {note}
        </p>
      ) : null}
    </div>
  );
}

function BandMessage({ viewModel }: { viewModel: ResultsViewModel }) {
  const { band, headline, hasUnscoredLine } = viewModel;
  const percent = formatPercent(headline.savingsPercent);
  const monthly = formatUsd(headline.monthlySavings);

  return (
    <section aria-labelledby="next-heading" className="flex flex-col gap-4">
      <h2 id="next-heading" className="sr-only">
        What this means
      </h2>

      {band === "high" ? (
        <div className="rounded-2xl bg-zinc-900 p-6 text-white md:p-8">
          <p className="text-sm font-medium uppercase tracking-wide text-emerald-300">
            Meterline
          </p>
          <p className="mt-2 text-2xl font-semibold">
            Capture more of this {monthly} a month with Meterline
          </p>
          <p className="mt-3 max-w-2xl text-zinc-200">
            At this volume, committed capacity and automatic routing are worth a
            conversation. The committed-use discount in the numbers above is an
            assumed flat {formatPercent(viewModel.assumptions.committedDiscount)}{" "}
            off list price; Meterline can tell you what is available for your
            exact workload and route each request to the cheapest model that can
            handle it.
          </p>
          <a
            href="#get-report"
            className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-emerald-400 px-5 py-2 font-semibold text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Talk to Meterline
          </a>
        </div>
      ) : null}

      {band === "mid" ? (
        <p className="rounded-2xl border border-zinc-200 bg-zinc-50 p-5 text-zinc-800">
          Switching models and turning on caching and batch pricing could cut
          your bill by about {percent}. If you want help capturing it, Meterline
          sells committed API capacity at a discount and routes each request to
          the cheapest model that can handle it.{" "}
          <a href="#get-report" className="font-medium underline underline-offset-4">
            Talk to us
          </a>
          .
        </p>
      ) : null}

      {band === "low" ? (
        <div className="rounded-2xl border border-zinc-300 bg-zinc-50 p-5 text-zinc-800">
          <p className="font-medium text-zinc-900">
            {headline.monthlySavings <= 0
              ? "Your setup already looks efficient."
              : `We found about ${monthly} a month in savings, which is small.`}
          </p>
          <p className="mt-2">
            {headline.monthlySavings <= 0
              ? "On today's prices we could not find a cheaper option that meets your quality requirement, and we are not going to invent savings."
              : headline.savingsPercent >= 0.2
                ? `That is a ${percent} cut in percentage terms, but at this spend it is a few dollars a month. It is probably not worth much engineering time.`
                : "At this spend, switching is probably not worth the engineering time."}
          </p>
          <p className="mt-3 text-zinc-700">
            Prices change often. We can tell you when something drops for your
            stack.
          </p>
          {/* TODO(step: lead capture): replace with the real price-drop signup form. */}
          <p className="mt-1 text-sm text-zinc-600">
            The &ldquo;tell me when prices drop for my stack&rdquo; signup goes live
            with report saving.
          </p>
        </div>
      ) : null}

      {hasUnscoredLine ? (
        <p className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-amber-950">
          At least one of your models has no quality score in our benchmark data.
          For those lines we do not recommend a downgrade, but caching, batch
          pricing and committed capacity still apply.
        </p>
      ) : null}

      {/* Anchor for the lead capture form added in the next step. */}
      <div id="get-report" />
    </section>
  );
}

function LeverChart({ levers }: { levers: LeverRow[] }) {
  return (
    <figure className="rounded-2xl border border-zinc-200 p-5 md:p-6">
      <figcaption className="mb-4 text-sm text-zinc-600">
        Monthly savings by lever, in the order they are applied
      </figcaption>
      <ol className="flex flex-col gap-5">
        {levers.map((lever) => (
          <li key={lever.key}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <span className="font-medium text-zinc-900">{lever.label}</span>
              <span className="font-semibold text-zinc-900">
                {formatUsd(lever.saving)} a month
              </span>
            </div>
            <div
              className="mt-1 h-3 w-full overflow-hidden rounded-full bg-zinc-100"
              aria-hidden="true"
            >
              <div
                className="h-full rounded-full bg-emerald-600"
                style={{ width: `${lever.widthPercent}%` }}
              />
            </div>
            <p className="mt-1 text-sm text-zinc-600">{lever.description}</p>
          </li>
        ))}
      </ol>
    </figure>
  );
}

function LineCard({ line }: { line: LineViewModel }) {
  return (
    <article className="flex flex-col gap-5 rounded-2xl border border-zinc-200 p-5 md:p-6">
      <header className="flex flex-col gap-1">
        <h3 className="text-xl font-semibold text-zinc-900">
          {line.title}: {line.taskLabel}
        </h3>
        <p className="text-sm text-zinc-600">
          {line.requestsPerMonth.toLocaleString("en-US")} requests a month,{" "}
          {line.avgInputTokens.toLocaleString("en-US")} input and{" "}
          {line.avgOutputTokens.toLocaleString("en-US")} output tokens each.
          Quality requirement: {line.qualityLabel}.
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-[1fr_auto_1fr] md:items-center">
        <div>
          <p className="text-sm text-zinc-600">Today</p>
          <p className="text-lg font-semibold text-zinc-900">{line.currentModelName}</p>
          <p className="text-zinc-800">{formatUsd(line.baseline)} a month</p>
        </div>
        <p className="text-2xl text-zinc-400" aria-hidden="true">
          →
        </p>
        <div>
          <p className="text-sm text-zinc-600">
            {line.changesModel ? "Recommended" : "Recommended (no model change)"}
          </p>
          <p className="text-lg font-semibold text-zinc-900">
            {line.recommendedModelName}
          </p>
          <p className="text-zinc-800">
            {formatUsd(line.finalCost)} a month, saving{" "}
            <span className="font-semibold text-emerald-800">
              {formatUsd(line.savings)}
            </span>
          </p>
        </div>
      </div>

      <p className="text-zinc-800">{line.reason}</p>
      <p className="text-sm text-zinc-700">{line.qualityNote}</p>

      {line.currentModelUnscored ? (
        <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
          We have no quality score for {line.currentModelName} on this task, so we
          do not recommend a downgrade for this line. Caching, batch pricing and
          committed capacity still apply.
        </p>
      ) : null}

      <OptionsTable line={line} />
    </article>
  );
}

function OptionsTable({ line }: { line: LineViewModel }) {
  if (line.options.length === 0) {
    return (
      <p className="text-sm text-zinc-700">
        No model in our catalog has a quality score that meets this requirement
        yet, so there is nothing to compare.
      </p>
    );
  }

  return (
    <div>
      <h4 className="mb-2 font-semibold text-zinc-900">Top options for this line</h4>
      <div
        className="overflow-x-auto rounded-lg border border-zinc-200"
        tabIndex={0}
        role="region"
        aria-label={`Model options for ${line.title}`}
      >
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <caption className="sr-only">
            Cheapest models that meet the quality requirement for {line.title}
          </caption>
          <thead className="bg-zinc-50 text-zinc-700">
            <tr>
              <th scope="col" className="px-3 py-2 font-medium">Model</th>
              <th scope="col" className="px-3 py-2 font-medium">
                Price per 1M tokens (in / out)
              </th>
              <th scope="col" className="px-3 py-2 font-medium">Quality tier</th>
              <th scope="col" className="px-3 py-2 font-medium">Monthly cost</th>
              <th scope="col" className="px-3 py-2 font-medium">Trade-off</th>
            </tr>
          </thead>
          <tbody>
            {line.options.map((option) => (
              <tr key={option.model.id} className="border-t border-zinc-200 align-top">
                <th scope="row" className="px-3 py-2 font-medium text-zinc-900">
                  {option.model.displayName}
                  {option.model.id === line.currentModelId ? (
                    <span className="ml-2 rounded bg-zinc-200 px-1.5 py-0.5 text-xs font-medium text-zinc-800">
                      your model
                    </span>
                  ) : null}
                </th>
                <td className="px-3 py-2 text-zinc-800">
                  {formatRate(option.model.inputPerMTok)} /{" "}
                  {formatRate(option.model.outputPerMTok)}
                </td>
                <td className="px-3 py-2 text-zinc-800">{option.tier} of 4</td>
                <td className="px-3 py-2 text-zinc-800">
                  {formatUsd(option.baselineCost)}
                </td>
                <td className="px-3 py-2 text-zinc-800">{option.tradeoff}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-zinc-600">
        Monthly cost here is list price on that model alone, before caching,
        batch and routing.
      </p>
    </div>
  );
}

function HowWeCalculated({ viewModel }: { viewModel: ResultsViewModel }) {
  const { assumptions } = viewModel;
  return (
    <section aria-labelledby="how-heading">
      <h2 id="how-heading" className="sr-only">
        How we calculated this
      </h2>
      <details className="rounded-2xl border border-zinc-200 p-5">
        <summary className="cursor-pointer text-lg font-semibold text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700">
          How we calculated this
        </summary>
        <div className="mt-4 flex flex-col gap-3 text-zinc-800">
          <p>
            Every number is plain arithmetic on published list prices. No AI is
            involved in the calculation.
          </p>
          <ol className="list-decimal pl-5">
            <li>
              <strong>Downgrade:</strong> the cheapest model whose quality tier
              meets your requirement for the task.
            </li>
            <li>
              <strong>Routing:</strong> {formatPercent(assumptions.routingShare)} of
              requests are assumed easy enough for a small model. This is an
              assumption, not a measurement, and it is skipped when you need
              frontier quality.
            </li>
            <li>
              <strong>Caching:</strong> the repeated prefix is priced at the
              provider&apos;s cached rate, on the model chosen in steps 1 and 2.
              Cache write fees are not modelled.
            </li>
            <li>
              <strong>Batch:</strong> the share of requests that can wait 24
              hours gets the provider&apos;s batch discount, on top of caching.
            </li>
            <li>
              <strong>Committed capacity:</strong> a flat{" "}
              {formatPercent(assumptions.committedDiscount)} off what is left.
              This is Meterline&apos;s assumed discount.
            </li>
          </ol>
          <p>
            Applying the levers in this order means savings on a model you stop
            using are never counted.
          </p>
          <p>
            Prices were last checked on {assumptions.pricesCheckedDate} from each
            provider&apos;s official pricing page. Quality tiers come from the{" "}
            <a
              href={assumptions.benchmarkUrl}
              className="font-medium underline underline-offset-4"
              target="_blank"
              rel="noopener noreferrer"
            >
              {assumptions.benchmarkVersion}
            </a>{" "}
            with documented task adjustments. Models without a score are never
            recommended.
          </p>
        </div>
      </details>
    </section>
  );
}
