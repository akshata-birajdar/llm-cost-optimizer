import "server-only";
import { Resend } from "resend";
import { formatUsd } from "@/lib/format";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

interface EmailArgs {
  to: string;
  reportUrl: string;
  annualSavings: number;
  kind: "report" | "price_alert";
}

/** Sends the report link. Returns false instead of throwing so a lead is never lost to an email error. */
export async function sendReportEmail(args: EmailArgs): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) return false;

  const savings = formatUsd(args.annualSavings);
  const url = escapeHtml(args.reportUrl);
  const alert = args.kind === "price_alert";
  const subject = alert
    ? "You're on the list: LLM price-drop alerts"
    : `Your LLM cost report: about ${savings} a year in savings`;
  const intro = alert
    ? "We will email you when prices change in a way that matters for your stack. Your report is saved here:"
    : `Your report found about ${savings} a year in potential savings. It is saved here:`;

  try {
    const { error } = await new Resend(key).emails.send({
      from,
      to: args.to,
      subject,
      text: `${intro}\n\n${args.reportUrl}\n\nPrices come from each provider's official pricing page. Reply to this email if anything looks wrong.`,
      html: `<p>${escapeHtml(intro)}</p><p><a href="${url}">${url}</a></p><p style="color:#555">Prices come from each provider's official pricing page. Reply to this email if anything looks wrong.</p>`,
    });
    return !error;
  } catch {
    return false;
  }
}
