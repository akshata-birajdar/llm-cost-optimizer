# Tests

Run everything: `npm test` (Vitest). Lint and type-check: `npm run lint` and `npm run typecheck`. CI runs all three on every push to main.

**100 automated tests across 12 files, all passing.** None call a real LLM or a real price page: the intake tests use a faked provider response, and the cost-engine tests use fake prices with hand-computed expectations in comments.

The brief's minimums: cost engine (5+, including the no-double-counting proof) is `tests/engine.test.ts`; LLM output validation (2+) is `tests/intake-schema.test.ts` and `tests/intake-run.test.ts`.

## Summary by file

| File | Tests | What it covers |
|---|---|---|
| tests/catalog.test.ts | 4 | Model catalog structure: unique ids, source URL and date, prices, every provider covered |
| tests/engine.test.ts | 8 | Cost engine: hand-computed baselines, downgrade respects tiers, caching on the post-downgrade model, batch share only, no double counting, already-efficient, routing, workload totals |
| tests/ids.test.ts | 3 | Report ids: 12 URL-safe characters, no repeats, unsafe ids rejected |
| tests/format.test.ts | 11 | Money, percent and label formatting; model ids replaced by display names |
| tests/intake-route.test.ts | 8 | POST /api/intake end to end with a faked provider: JSON response schema, key never echoed, 503 without key, fail closed in production, 502 on error or invalid data, 413 oversize, 400 malformed |
| tests/intake-run.test.ts | 16 | Intake flow with fake LLM: empty and over-long input, no key, fail-closed, rate limit, daily budget, timeout, provider error, invalid output; spend guards and cost bounds |
| tests/intake-schema.test.ts | 14 | LLM output validation: valid output, non-JSON, wrong shape, unknown model, bad enums, negative tokens, shares out of range, rounding, inferred cleanup |
| tests/leads.test.ts | 5 | Lead form validation: email normalisation, bad email, bad report id, spend band and company length, blank optional fields |
| tests/results.test.ts | 13 | Results view model: savings bands at $50 and $1,000, lever totals, honest quality notes, unscored models |
| tests/schema.test.ts | 7 | Form and workload schema validation |
| tests/smoke.test.ts | 1 | Test runner works |
| tests/tiers.test.ts | 10 | Quality tiers: score cutoffs, task adjustments and the tier-3 cap, requirement bounds, unscored models excluded |

## Every test

### tests/catalog.test.ts

- model catalog has unique ids
- model catalog gives priced models an https pricing page and an ISO checked date
- model catalog gives priced models a positive output price
- model catalog includes at least one model for each provider

### tests/engine.test.ts

- cost engine 1. baselineCost matches hand-computed values
- cost engine 2. downgrade respects the quality tier
- cost engine 3. caching is computed on the post-downgrade, post-routing models, not the original
- cost engine 4. batch applies only to the waitable share
- cost engine 5. levers are not double-counted
- cost engine 6. an already-efficient setup is flagged and gets no invented savings
- cost engine 7. routing blends easy traffic to the small model, never for frontier
- cost engine 8. workload totals equal the sum of the lines

### tests/format.test.ts

- formatUsd shows cents under $100
- formatUsd shows whole dollars with separators from $100
- formatUsd does not print $100.00 for values that round up to 100
- formatUsd treats non-finite input as zero
- formatRate and formatPercent keeps at least two decimals
- formatRate and formatPercent rounds a fraction to a whole percentage
- model and label helpers replaces catalog ids with display names and leaves other text alone
- model and label helpers falls back to the raw id for unknown models
- model and label helpers has plain-English labels
- humaniseReason swaps ids and the raw quality keyword for readable text
- humaniseReason leaves other sentences unchanged

### tests/ids.test.ts

- generates 12 URL-safe characters that pass validation
- does not repeat across many ids
- rejects ids that could escape a query or path

### tests/leads.test.ts

- accepts a minimal lead and normalises the email
- rejects an invalid email with a readable message
- rejects a malformed report id
- rejects an unknown spend band and over-long company names
- turns blank optional fields into undefined

### tests/intake-route.test.ts

- POST /api/intake calls the provider with a JSON response schema and returns validated lines
- POST /api/intake never echoes the API key in a response
- POST /api/intake returns 503 and never calls the provider when no key is set
- POST /api/intake fails closed in production when Redis is not configured
- POST /api/intake falls back with 502 when the provider errors
- POST /api/intake falls back with 502 when the provider returns invalid data
- POST /api/intake rejects an oversized body before doing anything else
- POST /api/intake returns 400 for a missing or malformed body

### tests/intake-run.test.ts

- runIntake returns validated lines on success and settles the real cost
- runIntake rejects empty and over-long input without calling the LLM
- runIntake is disabled without an API key, so the manual form still works
- runIntake fails closed when no spend store is configured
- runIntake stops at the rate limit before reserving spend or calling the LLM
- runIntake refuses once the daily budget is used up
- runIntake falls back on a timeout and keeps the reservation
- runIntake falls back when the LLM call throws
- runIntake falls back when the model returns data that fails validation
- runIntake falls back when the guards themselves fail
- spend guards limits each IP to the hourly allowance
- spend guards stops reserving once the daily cap would be exceeded
- spend guards never lets the cap exceed $5 a day, whatever the setting
- cost bounds reserves far less than a cent for the cheapest model and stays under $5/day at the cap
- cost bounds assumes flagship prices for a model it does not know
- cost bounds lists every catalog model in the system prompt

### tests/intake-schema.test.ts

- parseIntakeOutput accepts valid output and assigns ids
- parseIntakeOutput accepts the JSON as text
- parseIntakeOutput rejects text that is not JSON
- parseIntakeOutput rejects the wrong top-level shape
- parseIntakeOutput rejects an empty list of lines
- parseIntakeOutput rejects more than ten lines
- parseIntakeOutput rejects an unknown model id
- parseIntakeOutput rejects a task type or quality outside the allowed values
- parseIntakeOutput rejects negative or zero token counts and zero requests
- parseIntakeOutput rejects shares outside 0 to 1
- parseIntakeOutput rejects numbers given as strings
- parseIntakeOutput rounds fractional token counts instead of failing
- parseIntakeOutput drops unknown or duplicate names from inferred
- parseIntakeOutput defaults a missing inferred list to empty

### tests/results.test.ts

- result bands is low under $50 a month
- result bands is mid from $50 up to and including $1,000
- result bands is high above $1,000
- result bands is low when flagged already efficient, unless savings are above $1,000
- buildResultsViewModel lever totals add up to the monthly savings
- buildResultsViewModel sizes chart bars relative to the largest lever
- buildResultsViewModel uses display names, never raw model ids, in reasons
- buildResultsViewModel never shows raw quality keywords in reasons
- buildResultsViewModel returns at most three options per line
- buildResultsViewModel savings percent is 0 when current spend is 0
- buildResultsViewModel flags a current model that has no quality score
- buildResultsViewModel says plainly when the recommended model is below the requirement
- buildResultsViewModel confirms the requirement when the recommendation meets it

### tests/schema.test.ts

- parseWorkload accepts a valid line
- parseWorkload rejects an unknown model id
- parseWorkload rejects zero or negative input tokens
- parseWorkload rejects a share above 1
- parseWorkload rejects an empty workload
- parseWorkload rejects 11 lines
- parseWorkload returns readable issue strings

### tests/smoke.test.ts

- smoke runs the test runner

### tests/tiers.test.ts

- meetsRequirement accepts frontier only at tier 4
- meetsRequirement accepts good_enough at tiers 3 and 4 but not 2
- meetsRequirement accepts cheapest at tiers 2, 3, and 4 but not 1
- getTier returns undefined for an unknown model
- scoreToTier maps the judgment cutoffs
- adjustTier caps a positive adjustment at tier 3
- adjustTier lowers agentic work by one tier
- adjustTier leaves chat on the base tier
- TIERS omits models with no Artificial Analysis score
- TIERS cites an https source for every entry