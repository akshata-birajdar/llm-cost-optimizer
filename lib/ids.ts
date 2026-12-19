import { randomBytes } from "node:crypto";

const REPORT_ID = /^[A-Za-z0-9_-]{12}$/;

/** 12 URL-safe characters (72 bits): unguessable, so public links are not enumerable. */
export function newReportId(): string {
  return randomBytes(9).toString("base64url");
}

export function isReportId(value: unknown): value is string {
  return typeof value === "string" && REPORT_ID.test(value);
}
