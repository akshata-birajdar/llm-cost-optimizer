# Model tiers

## Method
Base tier comes from the Artificial Analysis Intelligence Index v5 score (max effort),
https://artificialanalysis.ai/leaderboards/models, methodology:
https://artificialanalysis.ai/methodology/intelligence-benchmarking
Checked 2026-12-16.

| Score | Base tier |
|---|---|
| 58 or more | 4 (frontier) |
| 45-57 | 3 |
| 30-44 | 2 |
| below 30 | 1 |

Task adjustments: classification/extraction +1 and summarisation +1 (capped at tier 3, so an uplift never creates a "frontier" model); agentic -1; chat, RAG and code generation use the base tier.
Models with no v5 score are excluded from recommendations.

## Scores
| Model | v5 score | Tier |
|---|---|---|
| Claude Fable 5.2 | 65 | 4 |
| GPT-6.3 Astra | 64 | 4 |
| Gemini 4 Neon | 62 | 4 |
| Gemini 4 Carbon | 60 | 4 |
| Claude Opus 5.5 | 59 | 4 |
| GPT-6.2 Sol | 57 | 3 |
| Claude Sonnet 5.5 | 55 | 3 |
| GPT-6.1 Terra | 51 | 3 |
| Claude Haiku 5.5 | 37 | 2 |
| DeepSeek V4.1 Flash | 32 | 2 |
| GPT-6 Luna | 28 | 1 |
| Mistral Large 4 | 25 | 1 |
Not scored on v5 (never recommended): Mistral Small 4, Ministral 3 3B, DeepSeek V4 Pro, GPT-OSS 120B and 20B (Groq), Gemini small model.

## Where I used judgment
- The tier cutoffs (58 / 45 / 30) are mine. GPT-6.2 Sol (57) sits one point under the frontier line, so the boundary is close to a tie with Opus 5.5 (59).
- The +1 uplift for classification and summarisation rests on provider positioning (Anthropic describes Haiku 5.5 as suited to classification, extraction and routing, https://platform.claude.com/docs/en/about-claude/pricing), not on a per-task benchmark.
- The -1 for agentic is a judgment that smaller models lose most on multi-step work.
- The index is a general benchmark, not a per-task test. Scores changed sharply between index versions (Mistral Large 4: 38 under v4.3.2, 25 under v5), so tiers can shift with the next version.
- Scores are at maximum reasoning effort; real cost and quality at lower effort will differ.