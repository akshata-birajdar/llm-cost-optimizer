# Metrics

A tool like this is used a few times a year, usually the week a bill hurts. Daily active users would reward the wrong thing, so every metric below is about reports and conversations, not return visits.

## North Star: qualified calls booked per month

A qualified call is a booked conversation with someone whose report shows at least $1,000 a month in savings and who asked for the call. It is the closest observable event to revenue for Meterline, and it only moves if three things all work: the tool reaches the right people, gives them a number they believe, and the offer is relevant. A raw visitor or report count can grow while the business learns nothing.

## Three input metrics

1. **Completed reports per 100 visitors.** Visitors who reach a results page. It measures the form and the plain-English intake. The AI fallback rate (intake calls that end in the manual form) is tracked beside it, because a broken helper shows up here first.
2. **Qualified share of reports.** Reports with at least $1,000 a month in savings, divided by all reports. It tells me whether I am reaching teams with real spend. My five conversations were with people spending $20 to $500 a month, so this is the number I trust least today.
3. **Call-request rate on qualified reports.** Share of qualified reports where the visitor ticks the call box after seeing the Meterline offer. It measures trust in the numbers and the offer. Email-save rate on all reports is the secondary read.

I also watch **shared-report visits per saved report** (visits to `/r/[id]` from outside the creator). Above 1.0, the share loop is growing the funnel by itself.

## What I would instrument first

Before launch, five events through a cookieless analytics tool, with no email or free text in any event: `report_completed` (savings band, line count, intake used or not), `intake_result` (ok, invalid, timeout, rate limited, budget), `report_saved`, `lead_submitted` (kind, wants_call), and `public_report_viewed` (referrer). Reports and leads are already rows in Supabase, so calls booked and qualified share can be counted with a query from day one. The first dashboard is a funnel: visit, report, qualified, lead, call.

## What number would make me change direction

After the first 500 reports, if **fewer than 2% are qualified**, the audience is wrong, not the copy. I would stop optimising the form and change who I reach: target agencies and teams running agents, and make usage-CSV import the entry point, since a pasted bill reaches high spenders better than a rough-guess form.

Two smaller tripwires: completion below 15% of visitors means fix the form first; an intake fallback rate above 20% means rewrite the prompt before spending effort on growth.