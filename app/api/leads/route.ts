import { NextResponse } from "next/server";
import { sendReportEmail } from "@/lib/email";
import { parseLead } from "@/lib/leads";
import { clientIp, createIpLimiter } from "@/lib/ratelimit";
import { getReport } from "@/lib/reports";
import { reportUrl } from "@/lib/site";
import { getSupabase } from "@/lib/supabase/server";

const MAX_BODY_CHARS = 2_000;
const LEADS_PER_IP_PER_HOUR = 5;
const limiter = createIpLimiter("leads", LEADS_PER_IP_PER_HOUR);

function json(body: unknown, status: number): NextResponse {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request): Promise<NextResponse> {
  const raw = await request.text();
  if (raw.length > MAX_BODY_CHARS) {
    return json({ ok: false, message: "That request is too large." }, 413);
  }
  const db = getSupabase();
  if (!db) {
    return json({ ok: false, message: "Saving is not available right now." }, 503);
  }
  if (!(await limiter.allow(clientIp(request)))) {
    return json({ ok: false, message: "Too many sign-ups from this network. Try again in an hour." }, 429);
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ ok: false, message: "Invalid request." }, 400);
  }
  const parsed = parseLead(body);
  if (!parsed.ok) {
    return json({ ok: false, message: parsed.issues[0] ?? "Invalid details." }, 400);
  }
  const lead = parsed.data;

  // Honeypot: pretend success so bots learn nothing.
  if (lead.website) return json({ ok: true, emailSent: false }, 200);

  const report = await getReport(lead.reportId);
  if (!report) return json({ ok: false, message: "We could not find that report." }, 404);

  const { error } = await db.from("leads").insert({
    report_id: lead.reportId,
    email: lead.email,
    company: lead.company ?? null,
    role: lead.role ?? null,
    spend_band: lead.spendBand ?? null,
    kind: lead.kind,
    wants_call: lead.wantsCall,
  });
  if (error) {
    return json({ ok: false, message: "We could not save your details. Please try again." }, 500);
  }

  const emailSent = await sendReportEmail({
    to: lead.email,
    reportUrl: reportUrl(lead.reportId),
    annualSavings: report.result.headline.annualSavings,
    kind: lead.kind,
  });
  return json({ ok: true, emailSent }, 200);
}
