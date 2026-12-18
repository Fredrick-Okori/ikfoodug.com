import "server-only";
import { isRegion } from "./regions";

/** Small helpers shared by the order and enquiry API routes. */

export const MAX = { short: 200, message: 5000 };

export function str(value: unknown, max = MAX.short): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function regionOf(value: unknown) {
  const code = str(value);
  return isRegion(code) ? code : "ug";
}

/** Honeypot: a hidden "website" field real visitors never fill in. Bots usually do. */
export function isBot(body: Record<string, unknown>) {
  return str(body.website) !== "";
}

export const json = (data: unknown, status = 200) => Response.json(data, { status });
