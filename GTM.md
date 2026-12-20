# Go-to-market

## Exact target user

**A founding engineer or CTO at a seed to Series A B2B SaaS company (5 to 40 people) that shipped an LLM feature in the last 12 months and now spends $3,000 to $30,000 a month on LLM APIs.** They chose one model at launch, pay the bill from a company card, and have no one whose job is cost. Secondary: an engineering lead at an AI agency running many client workflows.

An honest note: my five conversations were with builders spending $20 to $500 a month. They confirmed the pain, but none is the buyer above. Reaching the $3k+ spender is the main risk in this plan, and `METRICS.md` has a tripwire for it.

## The moment they need this

The invoice jumps, or finance asks why "AI" costs more than hosting. They search things like "reduce OpenAI API cost", "GPT vs Claude price per token", "prompt caching savings", "batch API discount" and "cheapest model for classification". A second moment is a launch: a feature is about to 10x traffic and someone has to estimate the bill.

## Where they spend time

- Hacker News (Show HN, and "Ask HN" cost threads), r/LocalLLaMA, r/OpenAI, r/SaaS
- Latent Space and LangChain/LlamaIndex Discords, plus the Latent Space and TLDR AI newsletters
- X: AI engineer lists and the replies under every pricing announcement from OpenAI, Anthropic and Google
- Indie Hackers and founder Slack groups; Pune and Bengaluru developer meetups

## First 100 users in 30 days, no paid budget

- **Days 1 to 7: ten real reports.** Run the tool on public workloads (a support bot, a RAG chatbot, a ticket tagger) and publish three shareable report links with the savings. Post one on X with the screenshot. Each is a demo and a share-loop test.
- **Days 8 to 14: Show HN.** "Show HN: see what you overpay on LLM APIs, every price sourced". Be in the thread for six hours and answer every pricing challenge with the source link. Aim for 20 to 40 of the 100 users here.
- **Days 15 to 21: reply where the pain is.** Search Reddit and X for "my OpenAI bill" posts, and answer with advice first and a report link only if it fits. Ten useful replies a day is about 2 hours.
- **Days 22 to 30: price-change content.** The next time a provider changes prices, publish a thread with the before/after report for a typical workload. Tag the newsletter writers who cover it.
- **Ask every user for one intro.** Close each saved report email with "who else on your team pays the bill?".

## One channel only Meterline can use

**The gateway itself.** Meterline's routing gateway already sees real traffic from customers on its free tier. It can generate this same report from their actual logs, with real token counts, and produce a share link. No outside tool has real usage data, and real data fixes this calculator's weakest input.

## What good week-1 numbers look like

Targets for the first seven days after launch, assuming one front-page-sized post:

- 1,500 visitors, 25% reach a report (about 375 reports)
- 15% of reports save an email (about 55)
- 5% of reports show $1,000 or more in monthly savings (about 19), and 5 of them request a call
- Intake fallback under 20%, and 0.5 shared-report visits per saved report

Under 300 visitors means the distribution failed. Plenty of reports with zero qualified ones means the audience failed. These are different problems and need different fixes.