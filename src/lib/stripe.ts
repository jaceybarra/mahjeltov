import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { config, isPaymentsConfigured } from "@/lib/config";

/**
 * A small Stripe client over its REST API (no SDK needed). Card details are
 * entered on Stripe's own Checkout page, never on this website, so the site
 * never sees or stores them.
 */

export class StripeError extends Error {
  constructor(message: string, readonly status: number, readonly code?: string) {
    super(message);
  }
}

type Params = Record<string, unknown>;

/** Stripe wants form encoding with bracketed keys: line_items[0][price_data][currency]=usd */
function encode(params: Params, prefix = "", out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (Array.isArray(v)) v.forEach((item, i) => (typeof item === "object" ? encode(item as Params, `${key}[${i}]`, out) : out.append(`${key}[${i}]`, String(item))));
    else if (typeof v === "object") encode(v as Params, key, out);
    else out.append(key, String(v));
  }
  return out;
}

async function stripe<T>(method: "GET" | "POST", path: string, params: Params = {}, idempotencyKey?: string): Promise<T> {
  if (!config.stripe.secretKey) throw new StripeError("Stripe is not configured", 0);
  const body = encode(params).toString();
  const url = `${config.stripe.apiBase}/v1/${path}${method === "GET" && body ? `?${body}` : ""}`;
  const res = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${config.stripe.secretKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
      "Stripe-Version": "2024-06-20",
      ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
    },
    body: method === "POST" ? body : undefined,
    cache: "no-store",
  });
  const json = (await res.json().catch(() => ({}))) as { error?: { message?: string; code?: string } } & T;
  if (!res.ok) throw new StripeError(json.error?.message ?? `Stripe request failed (${res.status})`, res.status, json.error?.code);
  return json;
}

export type CheckoutSession = {
  id: string;
  url: string | null;
  status: "open" | "complete" | "expired";
  payment_status: "paid" | "unpaid" | "no_payment_required";
  amount_total: number | null;
  currency: string | null;
  payment_intent: string | null;
  metadata: Record<string, string>;
  client_reference_id: string | null;
};

export function createCheckoutSession(opts: {
  registrationId: string;
  eventId: string;
  eventTitle: string;
  eventDateLine: string;
  amountCents: number;
  email: string;
  expiresAt: Date;
  successUrl: string;
  cancelUrl: string;
}) {
  return stripe<CheckoutSession>(
    "POST",
    "checkout/sessions",
    {
      mode: "payment",
      customer_email: opts.email,
      client_reference_id: opts.registrationId,
      expires_at: Math.floor(opts.expiresAt.getTime() / 1000),
      success_url: opts.successUrl,
      cancel_url: opts.cancelUrl,
      submit_type: "book",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: opts.amountCents,
            product_data: { name: `Seat: ${opts.eventTitle}`, description: opts.eventDateLine },
          },
        },
      ],
      metadata: { registration_id: opts.registrationId, event_id: opts.eventId },
      payment_intent_data: { metadata: { registration_id: opts.registrationId, event_id: opts.eventId } },
    },
    // Same hold, same session request: a double-click can't create two.
    `checkout-${opts.registrationId}-${Math.floor(opts.expiresAt.getTime() / 1000)}`,
  );
}

export const retrieveCheckoutSession = (id: string) => stripe<CheckoutSession>("GET", `checkout/sessions/${encodeURIComponent(id)}`);

/** Close an unpaid session so it can't be paid after the seat was released. */
export async function expireCheckoutSession(id: string) {
  try {
    await stripe("POST", `checkout/sessions/${encodeURIComponent(id)}/expire`);
    return true;
  } catch {
    return false; // already complete or expired
  }
}

export function refundPayment(paymentIntent: string, registrationId: string) {
  return stripe<{ id: string; status: string; amount: number }>(
    "POST",
    "refunds",
    { payment_intent: paymentIntent, metadata: { registration_id: registrationId } },
    `refund-${registrationId}`, // never refund the same reservation twice
  );
}

/**
 * Check a webhook really came from Stripe: HMAC-SHA256 of "timestamp.body"
 * with the endpoint's signing secret, within five minutes.
 */
export function verifyWebhookSignature(rawBody: string, header: string | null, secret = config.stripe.webhookSecret, toleranceSec = 300): boolean {
  if (!header || !secret) return false;
  const parts = header.split(",").map((p) => p.split("=") as [string, string]);
  const t = Number(parts.find(([k]) => k === "t")?.[1]);
  const sigs = parts.filter(([k]) => k === "v1").map(([, v]) => v);
  if (!Number.isFinite(t) || !sigs.length) return false;
  if (Math.abs(Date.now() / 1000 - t) > toleranceSec) return false;
  const expected = createHmac("sha256", secret).update(`${t}.${rawBody}`).digest();
  return sigs.some((s) => {
    const got = Buffer.from(s, "hex");
    return got.length === expected.length && timingSafeEqual(got, expected);
  });
}

export const paymentsReady = () => isPaymentsConfigured;
