# Architecture

## System diagram

```mermaid
flowchart LR
  V[Visitor browser] -->|1. free text, max 1500 chars| I["POST /api/intake"]
  I --> G{"Guards: per-IP limit, daily spend reserve (Upstash Redis)"}
  G -->|blocked or off| F[Manual form, clear message]
  G -->|ok| L[Gemini 3.5 Flash-Lite, JSON schema, 8s timeout]
  L --> Z{"Zod validation"}
  Z -->|invalid| F
  Z -->|valid| R["Review screen: edit values, Inferred badges"]
  F --> R
  R -->|localStorage autosave| V
  R -->|2. confirmed workload| E["Cost engine (pure TypeScript, no LLM)"]
  E --> P["/results page"]
  P -->|3. Save report| RP["POST /api/reports"]
  RP -->|server recomputes| DB[(Supabase Postgres: reports, leads)]
  P -->|4. email, optional call| LD["POST /api/leads"]
  LD --> DB
  LD --> M[Resend email with link]
  DB --> S["/r/[id] public page and OG image"]
  S --> V
```

## Data flow: plain English to final report

1. **Input.** The visitor types a description or fills the form. Form state autosaves to `localStorage` (validated on load, safe for server rendering).
2. **Intake (the only LLM call).** `/api/intake` rejects empty or over-long text, checks the per-IP limit, reserves worst-case spend, then calls Gemini with a closed model-id enum and a response schema. The answer is parsed and validated with the **same Zod `workloadSchema` the manual form uses**. The model never picks ids, and its output can only fill form fields.
3. **Review.** Extracted lines appear in the form. Guessed fields carry an "Inferred" badge, and editing a field clears it. No cost is shown until the user confirms.
4. **Engine.** `lib/engine` applies levers in a fixed order, each on the output of the previous one: downgrade, routing, caching, batch, committed (20%). Each lever's saving is measured against the cost entering that step, so a cache saving on a model you replaced can never appear. A test proves the lever savings sum to the total.
5. **Report.** `lib/results.ts` turns engine output into a view model (headline, levers, per-line top-three options, honesty band at $50 and $1,000). Saving a report sends only the workload; the server recomputes the result, so a client cannot store invented savings.
6. **Share.** The snapshot is stored under a 72-bit random id. `/r/[id]` renders it without email or company, and `opengraph-image.tsx` / `twitter-image.tsx` draw the savings figure for link previews.
7. **Lead.** `/api/leads` stores email (plus optional company, role, spend band, call request) in a separate `leads` table and sends the report link through Resend. A hidden honeypot field silently drops bots.

## Why this stack

- **Next.js 16 (App Router) + TypeScript strict.** One deployable holds the UI, server routes that keep API keys off the client, and dynamic OG images (`next/og`). A separate backend would add a deploy, CORS and a second place to leak a key. Server components render the public report with no client JavaScript, which helps the Lighthouse targets.
- **Zod 4 as the single source of truth.** The form, the LLM output and the report API all validate with the same schema, so AI output cannot reach the engine in a shape the form would reject.
- **Plain TypeScript engine with injected prices and tiers.** Deterministic, testable with fake prices and hand-computed expectations, and reusable on server and client.
- **Supabase (Postgres).** Relational reports and leads, JSONB snapshots, row-level security. RLS is enabled with no policies, so the public anon key can read nothing; only the server's service key can.
- **Upstash Redis.** Serverless instances share no memory, so rate limits and the spend counter must live outside them.
- **Tailwind, hand-built HTML bars for the lever chart.** Server-rendered, readable as text, no chart library in the bundle.

## How LLM cost and latency stay bounded

| Control | Value |
|---|---|
| Input length | 1,500 characters (also a 3,200-character request-body cap) |
| Output | 1,200 tokens max, temperature 0.1 |
| Timeout | 8 seconds, then the manual form |
| Per-IP limit | 5 intake calls per hour (sliding window) |
| Model | Cheapest Gemini model in the catalog |
| Daily cap | `DAILY_LLM_BUDGET_USD`, default $3, clamped to a hard maximum of $5 |

**Reserve before you spend.** Before each call, the worst-case cost (pessimistic 2.5 characters per token, full output allowance, about $0.004 on the default model) is added to a Redis counter with `INCRBY`. If that pushes the day past the cap, it is rolled back and the call is refused. After the call the reservation is replaced by the real cost from token usage. On timeout the reservation stays, because the request may still have been billed.

**When the cap is hit:** `/api/intake` returns 503 with a typed `budget` reason, the page says the AI helper has reached its daily limit, and the manual form keeps working. The same happens with no API key or no Redis: **in production the endpoint fails closed**. In-memory guards exist for local development only.

Because the cap is a single atomic counter, concurrent visitors cannot overshoot it, and the assignment's $5/day ceiling holds even if the env var is mis-set.

## Known limitations

- Cache-write cost is ignored (read rate only), and Groq's cache discount is stacked with batch although Groq says they do not stack. Both slightly overstate savings.
- Tiers come from one general benchmark with judgment adjustments per task (see `MODEL_TIERS.md`); there is no per-task test.
- Prices are checked by hand and dated; the app does not detect price changes.
- Client IP comes from `x-forwarded-for`, which Vercel sets; behind another host it could be spoofed.

## What I would change for 10,000 reports a day

- **Cache the public report.** Snapshots are immutable, so `/r/[id]` and its OG image can be CDN-cached or statically regenerated. Read load then barely touches Postgres.
- **Move email off the request path.** Put lead emails on a queue with retries and idempotency keys, so Resend latency or an outage never fails a sign-up.
- **Intake economics.** At about $0.004 worst-case per call, 3,000 intake calls a day is roughly $12, over today's $3 cap. I would raise the cap deliberately, add spend alerts, add Cloudflare Turnstile before the LLM call, and cache results for identical descriptions.
- **Database.** Add indexes on `leads(created_at)` and `reports(created_at)`, a retention rule for reports nobody opened, and a connection pooler.
- **Prices as data.** Store prices in a versioned table with effective dates, so a report records which price version produced it and price-change alerts become a diff job.
- **Observability.** Structured logs and counters for intake outcomes (ok, invalid, timeout, budget), so a rising fallback rate is visible before users complain.
