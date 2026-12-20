# Unit economics

All numbers are assumptions I chose, not Meterline's real figures. Change them and the conclusions move; the structure is what matters.

## What a converted customer is worth

- Average converted customer: **$5,000 a month at list price** of LLM spend moved onto Meterline capacity. That is the lower middle of my target user's $3k to $30k range.
- Meterline sells at 20% off list, so customer revenue is **$4,000 a month ($48,000 a year)**.
- Meterline buys committed capacity at an assumed 28% off list ($3,600), so gross profit is **$400 a month, a 10% gross margin on revenue**. This is the number I am least sure of. Resold API capacity is a thin-margin business.
- Customer life: 24 months (about 70% annual retention, and switching between providers is easy).
- **Lifetime gross profit (LTV): $400 x 24 = $9,600.** At a 3:1 LTV to CAC target, I can spend up to **$3,200** to win one customer.

## CAC by channel

| Channel | Cash | Time | Cost per customer |
|---|---|---|---|
| Show HN, X posts, Reddit replies (organic) | $0 | about 40 hours in month one, valued at $40 an hour = $1,600 | $16 per user for the first 100 users; per customer it depends on the funnel below, but stays far under $3,200 |
| Sponsored dev newsletter slot (the one paid test I would run) | $1,500 for about 3,000 visitors | 3 hours | about $1,480 (calculation below) |
| Meterline gateway "report from your real logs" | near $0 | engineering time once | lowest of all, because the user is already a customer; this is an upsell, not acquisition |

Newsletter math: 3,000 visitors x 25% report = 750 reports. At 1.5% asking for a call that is 11.25 requests. 60% show up (6.75 calls), and 15% of held calls pay (about 1.0 customers). $1,500 / 1.0 = about $1,480.

## Conversion rates needed

The funnel I need: **visit to report 25%, report to call requested 1.5%, call requested to held 60%, held to paying 15%.** The 1.5% comes from roughly 5% of reports showing $1,000+ monthly savings, and about 30% of those asking for a call.

Break-even bounds: with an allowed CAC of $3,200 and a 15% close rate, each held call may cost up to **$480**, and each requested call up to **$288**. If the close rate drops to 7%, those fall to $224 and $134, and the sponsored slot stops paying back. The close rate and the margin are the two assumptions that decide whether this works.

## What must be true for $1M ARR in 18 months

$1,000,000 / $48,000 = about **21 customers** (roughly 1.2 new customers a month on average, with a ramp). Working backwards through the funnel:

- 21 customers / 15% = 140 held calls
- 140 / 60% = 233 calls requested
- 233 / 1.5% = about 15,400 reports
- 15,400 / 25% = about **62,000 visitors over 18 months**, about 3,400 a month

That traffic is reachable with one good Hacker News launch, steady search traffic and the share loop. The harder condition is the 1.5%: it needs **at least 5% of reports to come from teams spending $5,000+ a month**, and my own interviews so far were with people spending under $500. Other things that must be true:

- A 60-day sales cycle that still fits inside the 18 months, so most customers must close by month 15.
- Margin holds at 10%. At 5%, LTV halves to $4,800, the CAC ceiling drops to $1,600, and I need about 42 customers for the same $1M.
- Customers actually move spend to Meterline and do not just take the free report and switch models themselves. That is the intended outcome for the user and the main leak for the business, so the call has to offer something the report cannot: the committed discount and the routing gateway.

Revenue here counts resold spend, not Meterline fees on top. If the gateway adds a subscription fee, every number above improves.