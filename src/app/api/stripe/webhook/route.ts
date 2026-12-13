import { isPaymentsConfigured } from "@/lib/config";
import { getStore } from "@/lib/data/store";
import { confirmFromSession, releaseHolds } from "@/lib/payments";
import { verifyWebhookSignature, type CheckoutSession } from "@/lib/stripe";

/**
 * Stripe calls this when a checkout is paid or expires. Register it in the
 * Stripe dashboard (Developers → Webhooks) as  https://YOUR-SITE/api/stripe/webhook
 * with the events checkout.session.completed, checkout.session.async_payment_succeeded
 * and checkout.session.expired. Every call is checked against the signing secret.
 */
export async function POST(req: Request) {
  if (!isPaymentsConfigured) return new Response("Payments are not configured", { status: 503 });
  const raw = await req.text();
  if (!verifyWebhookSignature(raw, req.headers.get("stripe-signature"))) {
    return new Response("Invalid signature", { status: 400 });
  }
  let event: { type: string; data: { object: CheckoutSession } };
  try {
    event = JSON.parse(raw);
  } catch {
    return new Response("Bad payload", { status: 400 });
  }

  try {
    const session = event.data?.object;
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded":
        await confirmFromSession(session);
        break;
      case "checkout.session.expired": {
        const id = session.metadata?.registration_id || session.client_reference_id;
        const reg = id ? await (await getStore()).getRegistration(id) : null;
        if (reg) await releaseHolds(reg.eventId);
        break;
      }
    }
  } catch (err) {
    // A 500 makes Stripe retry later, which is what we want.
    console.error("Stripe webhook failed", event.type, err);
    return new Response("Webhook handling failed", { status: 500 });
  }
  return Response.json({ received: true });
}
