## Day 1 — 2026-12-16
**Hours worked:** 2:30 hours
**Shipped today:** Next.js 16 + TypeScript + Tailwind scaffold; Zod, Recharts, Supabase, Resend, Upstash and Vitest installed; CI workflow (lint, typecheck, tests); env template; workload types and model catalog skeleton; quality tier helpers; deterministic cost engine with ordered levers (downgrade, routing, caching, batch, committed discount); 17 passing tests, including a proof that levers are not double-counted.
**Learned:** Latest Vitest needs @types/node 22+. Next.js 16 has no `next lint`. `.env*` in .gitignore also blocks .env.example unless you add an exception. Next.js generates `LayoutProps` only after a dev or build run, so typecheck can pass locally and fail on a clean CI machine. Routing as I first specified it would almost never trigger, because downgrade already picks the cheapest qualifying model, so I changed routing to use the cheapest tier-2-or-higher model for easy requests.
**Stuck on:** CI failed five times before going green: a peer-dependency conflict on `npm ci` (fixed with `--legacy-peer-deps`), then the missing `LayoutProps` type (fixed with an explicit layout props type). Also a wrong remote URL on the first push.
**Assumptions:** Routing sends 60% of requests to the small model (assumed split, not measured). Committed discount is a flat 20%. Cache write costs are ignored for now (simplification). Prices in the catalog are still placeholders and will be filled from official pages.
**Tomorrow:** Send customer outreach, collect real prices for the six providers, fill in tiers with source URLs, start the workload form with persistence.

## Day 2 — 2026-12-17
**Hours worked:** 2:45 hours
**Shipped today:** Zod workload schema with readable error messages (lib/schema.ts); localStorage helpers that validate on load and are safe for server rendering (lib/storage.ts); workload form with multiple lines, provider-filtered model select, sliders for cacheable and batchable share, quality radio group, accessible inline errors, debounced autosave and reset; placeholder results page showing current, optimised and annual savings; 7 schema tests (30 passing in total); lint, typecheck, test and build all pass; manual test of add/remove lines, persistence, validation, keyboard focus and results; CI #15 green; updated the Gemini small model to 3.5 Flash-Lite.
**Learned:** Loading saved state with useSyncExternalStore avoids hydration mismatches without calling setState in an effect. The engine marks a workload "already efficient" whenever savings are under $50 a month, so a roughly 95% cut on a $12 workload still says "yes". Models with no quality score, such as Mistral Small 4, run without errors, but the results page does not say they are unscored.
**Stuck on:** Hit my Cursor usage limit partway through, so the form and results files were written by hand with Claude. I extracted the zip into the app folder by mistake, so the files landed in app/app and had to be moved. The CI workflow file was deleted in my working tree and I restored it with git restore.
**Assumptions:** The form saves only valid states, so a reload while a field is invalid restores the last valid version. Editing an inferred field clears its "Inferred" badge. Gemini 3.5 Flash-Lite prices came from the launch report and price trackers, then I checked them against Google's page.
**Tomorrow:** Step 7: results page with display names, a before/after chart, savings per lever, an honest message for small spend and unscored models, and the Meterline call-to-action.

## Day 3 — 2026-12-18

**Hours worked:** ~4 (estimate: one large commit at 3:56 PM, plus local debugging of the API key and build)

**Shipped today:** Plain-English intake end to end: `/api/intake` route, Gemini call with structured JSON output and an 8 second timeout (`lib/intake/llm.ts`), the prompt and response schema (`lib/intake/prompt.ts`), Zod validation of the model's answer against the same workload schema as the form (`lib/intake/schema.ts`), and the intake box with "Inferred" badges. Added spend guards: per-IP limit, a daily budget reserved before each call and settled after, and fail-closed behaviour when the key or Redis is missing. Added `tests/intake-route.test.ts`, `intake-run.test.ts` and `intake-schema.test.ts` using a faked provider; PROMPTS.md written; TESTS.md updated.

**Learned:** Structured AI output still needs proper validation before using it in the application. I also learned why spend limits should be checked before making an API call, rather than only after it finishes.

**Stuck on:** The production build failed because of a conflict between the Node.js runtime setting and Next.js Cache Components. Also had trouble getting the AI helper to work locally and had to troubleshoot the API key configuration.

**Assumptions:** Intake text is capped at 1,500 characters and output at 1,200 tokens. Daily cap defaults to $3 and is clamped to $5 in code. The timeout keeps the reservation because a timed-out request may still be billed.

**Tomorrow:** Reports table, save and share URL, lead capture, email.

## Day 4 — 2026-12-19

**Hours worked:** ~2 (estimate: investigation and debugging only, no commits)

**Shipped today:** No new feature commit. Investigated the Next.js 16 prerendering issue involving Cache Components, Supabase report access and Open Graph image generation. Inspected the report and image-generation routes and worked on making the dynamic report data compatible with production builds.

**Learned:** Next.js Cache Components requires careful handling of runtime data. Dynamic database access during prerendering can cause a production build to fail even when the application works locally.

**Stuck on:** The report and Open Graph routes were accessing dynamic report data during prerendering. The correct way to handle this with the new Next.js caching behaviour took some debugging.

**Tomorrow:** Fix the dependency and CI state, then build sharing and lead capture.

## Day 5 — 2026-12-20

**Hours worked:** ~5 (estimate: commits between 12:17 AM and 3:37 AM, plus the testing and fixes done earlier that day)

**Shipped today:** Fixed the Vitest setup by adding `vite` and aligned the docs with the Gemini intake (commit 05f3884). Supabase `reports` and `leads` tables with migrations and row-level security on. `POST /api/reports` recomputes the savings on the server from the workload only, so a client cannot store made-up numbers. `POST /api/leads` with a per-IP limit, a honeypot field and the Resend email with the report link. Public report page `/r/[id]` with no email or company, a 72-bit random report id, and dynamic Open Graph and Twitter images that show the savings figure. Removed a duplicate Supabase client I had put in the wrong folder.

Also completed local manual testing of report generation, public sharing, lead capture and email delivery. Fixed the Next.js prerendering issue using `export const instant = false` on the public report route. All 100 tests passed, typecheck and lint passed, and the production build succeeded. Committed the changes as `97202cd` and pushed all pending commits to GitHub; CI run #23 passed.

**Learned:** I learned how to connect the full flow between Next.js API routes, Supabase, Resend and public report URLs. I also understood that server-side recalculation is important because client-submitted savings values should not be trusted.

**Stuck on:** The production build initially failed because Next.js was trying to prerender the dynamic public report route. Adding `connection()` alone did not solve it, so I used `export const instant = false` to allow the route to render dynamically. Also had to configure the missing email sender and Upstash Redis environment variables during local testing.

**Assumptions:** Reports are public by link only and unguessable rather than login-protected. The price-alert signup reuses the leads table with `kind = 'price_alert'`.

**Tomorrow:** Deploy check, Lighthouse on the live URL, README screenshots and demo video, final docs.

## Day 6 — 2026-12-21

**Hours worked:** [YOU: fill at the end of the day]

**Shipped today:** [YOU: edit this list to what you actually finished] Restored `.github/workflows/ci.yml` and confirmed the latest commit is green. Removed the unused `recharts` dependency. Checked the deployed Vercel app end to end (intake, report save, share link, email, Open Graph preview). Ran Lighthouse mobile on the live URL: Performance [X], Accessibility [X], Best Practices [X]. Added README screenshots and the demo video link. Filled in "Things I tried that did not work" in PROMPTS.md. Finished RETRO.md, GTM.md, UNIT_ECONOMICS.md, METRICS.md, LANDING_COPY.md and ARCHITECTURE.md.

**Learned:** [YOU: fill at the end of the day]

**Stuck on:** [YOU: fill at the end of the day, or "nothing blocking"]

**Tomorrow:** Submit the Google Form.