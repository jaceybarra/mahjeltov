import "server-only";
import { headers } from "next/headers";

/**
 * Lightweight spam and abuse protection, with no third-party service:
 *  1. a hidden "website" field that people never see but bots fill in,
 *  2. a minimum time between the form appearing and being sent,
 *  3. a per-visitor rate limit.
 * The rate limit lives in server memory, so on serverless hosting it is a
 * best-effort speed bump (the database still prevents duplicates/overbooking).
 */
const buckets = new Map<string, number[]>();

export async function clientKey() {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "local").trim();
}

export async function rateLimited(scope: string, max: number, windowMs: number) {
  const key = `${scope}:${await clientKey()}`;
  const t = Date.now();
  const hits = (buckets.get(key) ?? []).filter((x) => t - x < windowMs);
  hits.push(t);
  buckets.set(key, hits);
  if (buckets.size > 5000) buckets.clear();
  return hits.length > max;
}

export type SpamCheck = { ok: true } | { ok: false; silent: boolean; message: string };

export function checkSpam(form: FormData, minMs = 2500): SpamCheck {
  if (String(form.get("website") ?? "").trim() !== "") {
    // Bot: pretend nothing happened, store nothing.
    return { ok: false, silent: true, message: "" };
  }
  const started = Number(form.get("startedAt") ?? 0);
  if (!started || Date.now() - started < minMs) {
    return { ok: false, silent: false, message: "That was quick! Please take a moment to check your details, then send again." };
  }
  return { ok: true };
}
