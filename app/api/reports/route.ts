import { NextResponse } from "next/server";
import { clientIp, createIpLimiter } from "@/lib/ratelimit";
import { saveReport } from "@/lib/reports";
import { parseWorkload } from "@/lib/schema";
import { isSupabaseConfigured } from "@/lib/supabase/server";
import { reportUrl } from "@/lib/site";

const MAX_BODY_CHARS = 20_000;
const REPORTS_PER_IP_PER_HOUR = 10;
const limiter = createIpLimiter("reports", REPORTS_PER_IP_PER_HOUR);

function json(body: unknown, status: number): NextResponse {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request): Promise<NextResponse> {
  const raw = await request.text();
  if (raw.length > MAX_BODY_CHARS) {
    return json({ ok: false, message: "That request is too large." }, 413);
  }
  if (!isSupabaseConfigured()) {
    return json({ ok: false, message: "Saving reports is not available right now." }, 503);
  }
  if (!(await limiter.allow(clientIp(request)))) {
    return json({ ok: false, message: "Too many reports from this network. Try again in an hour." }, 429);
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ ok: false, message: "Invalid request." }, 400);
  }
  const workload = (body as { workload?: unknown } | null)?.workload;
  const parsed = parseWorkload(workload);
  if (!parsed.ok) {
    return json({ ok: false, message: parsed.issues[0] ?? "Invalid workload." }, 400);
  }

  try {
    const id = await saveReport(parsed.data);
    return json({ ok: true, id, url: reportUrl(id) }, 201);
  } catch {
    return json({ ok: false, message: "We could not save your report. Please try again." }, 500);
  }
}
