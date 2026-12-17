# Pricing sources

All prices USD per 1M tokens, checked 2026-12-16. Short-context, standard processing unless noted.

## OpenAI
Source: https://developers.openai.com/api/docs/pricing
- GPT-6.3 Astra: input $8.00 / output $40.00 — cached $0.40, 30-min write $10.00
- GPT-6.2 Sol: $2.00 / $10.00 — cached $0.10, write $2.50
- GPT-6.1 Terra: $1.00 / $5.00 — cached $0.05, write $1.25
- GPT-6 Luna: $0.10 / $0.50 — cached $0.01, write $0.125
- Batch: 50% off. Not modelled: Fast mode, long-context rates, regional uplift, 12-hour writes.

## Anthropic
Source: https://platform.claude.com/docs/en/about-claude/pricing
- Claude Fable 5.2: $8.00 / $40.00 — cache hit $0.20, 5-min write $10.00
- Claude Opus 5.5: $4.00 / $20.00 — cache hit $0.20, write $5.00
- Claude Sonnet 5.5: $2.00 / $10.00 — cache hit $0.10, write $2.50
- Claude Haiku 5.5: $0.10 / $0.50 (prompts up to 100K) — cache hit $0.01, write $0.125
- Batch: 50% off. Not modelled: Haiku above 100K tokens ($0.50 / $2.50), fast mode, 1-hour writes.

## Google Gemini
Source: https://ai.google.dev/gemini-api/docs/pricing
- Gemini 4 Carbon: $4.00 / $20.00 — cache read $0.20 (introductory $2 / $10 ended Nov 30, 2026)
- Gemini 4 Neon: $3.00 / $15.00 — cache read $0.15
- Gemini 3.5 Flash-Lite: $0.30 / $2.50 — cache read $0.03, batch 50% (checked 2026-12-17; released 2026-07-21; replaces 3.1 Flash-Lite, which is scheduled to shut down 2027-05-07)
- Batch: 50% (paid tier). No cache-write price recorded (null). Storage fees for caching not modelled.

## Mistral
Source: https://docs.mistral.ai/inference/pricing
- Mistral Large 4: $0.70 / $2.10 — cached input $0.07
- Mistral Small 4: $0.15 / $0.60 — cached $0.015
- Ministral 3 3B: $0.10 / $0.10 — cached $0.01
- Note: mistral.ai/pricing showed Small 4 at $0.10 / $0.30, which conflicts with docs.mistral.ai; the docs page is used.
- Batch: 50% (from https://docs.mistral.ai/inference/batch-processing; confirm). No cache-write price.

## DeepSeek
Source: https://api-docs.deepseek.com/quick_start/pricing/
- DeepSeek V4 Pro (deepseek-v4-pro): off-peak $0.66 / $1.98, cache hit $0.022
- DeepSeek V4.1 Flash (deepseek-flash): off-peak $0.15 / $0.60, cache hit $0.003
- Peak prices are 2x. Only two models exist, so there is no mid model. No batch discount listed.

## Groq (open-weight models)
Source: https://console.groq.com/docs/models and https://console.groq.com/docs/prompt-caching
- GPT-OSS 120B (openai/gpt-oss-120b): $0.33 / $0.71, cached input 50% off ($0.165)
- GPT-OSS 20B (openai/gpt-oss-20b): $0.17 / $0.36, cached input 50% off ($0.085)
- Batch: 50% off all tokens; the caching discount does not stack with batch (the engine stacks them, a simplification).
- Llama models are listed as "Contact Sales", so no public price. No mid model.