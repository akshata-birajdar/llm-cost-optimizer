# Tests

Run all: `npm test` (Vitest). CI runs lint, typecheck and tests on every push to main.

| File | Test | What it covers |
|---|---|---|
| tests/smoke.test.ts | runs the test runner | Test setup works |
| tests/catalog.test.ts | 4 tests | Unique ids, source URL and date on priced models, output price present, every provider covered |
| tests/tiers.test.ts | 4 tests | meetsRequirement bounds for frontier, good_enough and cheapest; getTier returns undefined for unknown models |
| tests/engine.test.ts | 1. baselineCost | Hand-computed baseline for three models |
| tests/engine.test.ts | 2. downgrade respects tier | good_enough, cheapest and frontier pick the right model |
| tests/engine.test.ts | 3. caching on post-downgrade model | Caching saving is 49.5, not the 450 a BIG-based calculation would give |
| tests/engine.test.ts | 4. batch on waitable share only | Zero when nothing can wait; 55 at 40% |
| tests/engine.test.ts | 5. no double counting | baseline minus sum of lever savings equals final cost; final is never negative |
| tests/engine.test.ts | 6. already efficient | Only the committed discount applies; flagged efficient |
| tests/engine.test.ts | 7. routing | 60/40 blend saves 225; frontier never routes |
| tests/engine.test.ts | 8. workload totals | Totals equal sum of lines; annual = monthly x 12 |

LLM output validation tests (intake schema) will be added with the intake feature.