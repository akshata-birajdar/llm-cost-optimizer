# LLM Cost Optimizer

A free tool that shows how much a team overpays for LLM APIs. Describe your workload (models, volumes, token lengths, task type, quality bar) and get an instant breakdown of cheaper models, caching, batch pricing, routing and committed capacity, with a total monthly and annual saving. Built for engineers and founders who picked one model at launch and never revisited it.

**Live:** https://llm-cost-optimizer-lilac.vercel.app/  ·  **Demo video:** <ADD VIDEO LINK>

## Screenshots

### 1. AI-Powered Workload Intake

Users describe their LLM usage in plain English.
Gemini converts it into structured workload details.

![AI Workload Intake](ai-workload-intake.png)

### 2. Workload Configuration & Cost Calculator

Users can configure multiple LLM workload lines by selecting providers, models, monthly requests, input and output tokens, and task types. They can also set quality requirements, caching and batch processing preferences before calculating potential savings.

![Workload Configuration](workload-configuration.png)
### 3. LLM Cost Report & Sharing

Displays current vs. optimised monthly spend and potential annual savings at a glance.
Users can copy a shareable public link or email the report directly to themselves.

![LLM Cost Report](llm-cost-report.png)

### 4. Where the Savings Come From

Breaks down monthly savings sequentially across each optimization lever—model downgrade, routing, prompt caching, batch pricing, and committed capacity—so no savings are double-counted.

![Savings Breakdown](savings-breakdown.png)

### 5. Line-by-Line Model Breakdown

Compares your current model against recommended cheaper alternatives with exact monthly savings.
Includes a side-by-side table of top options, pricing, quality tiers, and trade-offs.

![Line by Line Breakdown](line-by-line-breakdown.png)

## Quick start

```bash
git clone https://github.com/akshata-birajdar/llm-cost-optimizer.git
cd llm-cost-optimizer
npm install        # .npmrc sets legacy-peer-deps
cp .env.example .env.local   # fill in the values listed below
npm run dev        # http://localhost:3000
npm run lint && npm run typecheck && npm test
```

Deploy: import the repo into Vercel (framework preset Next.js) and add the environment variables below.

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Server-side Gemini key and model (default `gemini-3.5-flash-lite`) for the plain-English intake |
| `DAILY_LLM_BUDGET_USD` | Hard daily spend cap for the intake endpoint |
| `SUPABASE_URL`, `SUPABASE_SERVICE_KEY` | Reports and leads storage |
| `RESEND_API_KEY`, `EMAIL_FROM` | Transactional email |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Rate limits and spend counter |
| `NEXT_PUBLIC_SITE_URL` | Public URL for emails and share links |

The calculator works with none of these set; they are only needed for the AI intake, saved reports and email.

## Decisions

1. **Deterministic engine, AI only at the edge.** Cost maths and recommendations are pure TypeScript with injected price and tier tables, so they are testable and reproducible. The LLM is used only to turn free text into form fields, validated against the same Zod schema as the form.
2. **Levers applied in a fixed order** (downgrade, routing, caching, batch, committed) and each computed on the previous result, so savings on a model you stopped using are never counted. A test proves the lever savings add up to the total.
3. **Quality tiers from one public benchmark.** Tiers come from the Artificial Analysis Intelligence Index v5 with documented task adjustments, not from my opinion. Models without a score are never recommended. Index versions changed scores sharply (Mistral Large 4: 38 to 25), so the version is recorded.
4. **Routing uses an assumed 60% easy-request share.** It is an assumption, stated on the results page, and skipped when the user needs frontier quality.
5. **Hand-built lever chart instead of a chart library.** Plain HTML bars render on the server, add no JavaScript, and are readable as text, which helps accessibility and the Lighthouse score.
6. **No login, state in the browser first.** The form persists to localStorage and only asks for an email after the user has seen results.

See `ARCHITECTURE.md`, `PRICING_SOURCES.md`, `MODEL_TIERS.md` and `TESTS.md` for details.