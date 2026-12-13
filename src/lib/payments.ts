import "server-only";
import { revalidatePath } from "next/cache";
import { config, isPaymentsConfigured } from "@/lib/config";
import { getStore, hasActiveHold } from "@/lib/data/store";
import { organizerNotice, paymentNoSeatEmail, rsvpEmail, sendEmail } from "@/lib/email";
import { formatMoney } from "@/lib/money";
import {
  createCheckoutSession, expireCheckoutSession, refundPayment, retrieveCheckoutSession, type CheckoutSession,
} from "@/lib/stripe";
import { formatDate, formatTimeRange } from "@/lib/time";
import type { ClubEvent, Registration } from "@/lib/types";

/**
 * Seat payments, start to finish:
 *  1. RSVP to a paid event → the seat is HELD (pending_payment) and the guest
 *     goes to Stripe Checkout.
 *  2. Stripe tells us it's paid (signed webhook, or we ask Stripe directly
 *     when the guest returns) → the seat is confirmed. The return page alone
 *     is never trusted.
 *  3. A hold that runs out goes back to the pool and the waitlist is offered it.
 */

const MIN_SESSION_MS = 31 * 60_000; // Stripe requires at least 30 minutes
const MAX_SESSION_MS = 23.5 * 3600_000; // and at most 24 hours

function revalidateEventPages(e: ClubEvent, token?: string) {
  try {
    revalidatePath("/");
    revalidatePath("/events");
    revalidatePath(`/events/${e.slug}`);
    revalidatePath(`/admin/events/${e.id}`);
    if (token) revalidatePath(`/rsvp/${token}`);
  } catch {
    // Called while a page renders (the Stripe return page), where revalidation isn't allowed.
    // Those pages are rendered fresh on every visit anyway.
  }
}

/** Email guests whom a freed seat just went to: free events confirm, paid events offer. */
export async function notifyPromoted(e: ClubEvent, promoted: Registration[]) {
  for (const p of promoted) await sendEmail({ to: p.email, ...rsvpEmail(p.status === "pending_payment" ? "offered" : "promoted", e, p) });
}

/** Expire lapsed holds (closing their Stripe pages) and offer the seats onward. */
export async function releaseHolds(eventId?: string) {
  const store = await getStore();
  const { expired, promoted } = await store.releaseExpiredHolds(eventId);
  if (isPaymentsConfigured) for (const r of expired) if (r.stripeSessionId) await expireCheckoutSession(r.stripeSessionId);
  const byEvent = new Map<string, Registration[]>();
  for (const p of promoted) byEvent.set(p.eventId, [...(byEvent.get(p.eventId) ?? []), p]);
  for (const [id, regs] of byEvent) {
    const e = await store.getEvent(id);
    if (e) await notifyPromoted(e, regs);
  }
  return { expired: expired.length, promoted: promoted.length };
}

export type CheckoutStart = { url: string } | { paid: true } | { error: string };

/** Send a guest with a held seat to Stripe. Reuses an open session when there is one. */
export async function startCheckout(reg: Registration, e: ClubEvent): Promise<CheckoutStart> {
  if (!isPaymentsConfigured) return { error: "Online payment isn't set up yet. Please contact us and we'll help." };
  if (!hasActiveHold(reg)) return { error: "The hold on this seat has ended." };
  if (e.status !== "published") return { error: "This gathering is no longer taking reservations." };

  if (reg.stripeSessionId) {
    try {
      const existing = await retrieveCheckoutSession(reg.stripeSessionId);
      if (existing.status === "open" && existing.url) return { url: existing.url };
      if (existing.status === "complete" && existing.payment_status === "paid") {
        await confirmFromSession(existing);
        return { paid: true };
      }
    } catch (err) {
      console.error("Could not look up the previous checkout session", err);
    }
  }

  const now = Date.now();
  const hold = new Date(reg.holdExpiresAt!).getTime();
  // The payment page closes a little before the hold ends, so a payment can't land after the seat is released.
  const sessionEnds = Math.min(Math.max(hold - 3 * 60_000, now + MIN_SESSION_MS), now + MAX_SESSION_MS);
  const holdUntil = new Date(Math.max(hold, sessionEnds + 3 * 60_000)).toISOString();
  const amount = reg.amountCents ?? e.seatPriceCents ?? 0;
  if (amount < 50) return { error: "This seat has no price set. Please contact us." };

  const session = await createCheckoutSession({
    registrationId: reg.id,
    eventId: e.id,
    eventTitle: e.title,
    eventDateLine: `${formatDate(e.startsAt)}, ${formatTimeRange(e.startsAt, e.endsAt)} (Mountain Time)`,
    amountCents: amount,
    email: reg.email,
    expiresAt: new Date(sessionEnds),
    successUrl: `${config.siteUrl}/rsvp/${reg.token}?session_id={CHECKOUT_SESSION_ID}`,
    cancelUrl: `${config.siteUrl}/rsvp/${reg.token}?checkout=cancelled`,
  });
  const store = await getStore();
  const attached = await store.attachCheckout(reg.id, session.id, holdUntil);
  if (!attached || !session.url) {
    await expireCheckoutSession(session.id);
    return { error: "The hold on this seat has ended." };
  }
  return { url: session.url };
}

/**
 * Record a payment Stripe has confirmed. Called from the signed webhook and
 * from the guest's return page (after asking Stripe). Safe to run twice.
 */
export async function confirmFromSession(session: CheckoutSession): Promise<"confirmed" | "already" | "no-seat" | "ignored"> {
  const regId = session.metadata?.registration_id || session.client_reference_id;
  if (!regId || session.payment_status !== "paid") return "ignored";
  const store = await getStore();
  const res = await store.markPaid(regId, {
    sessionId: session.id,
    paymentIntent: session.payment_intent,
    amountCents: session.amount_total ?? 0,
  });
  if (res.result === "not-found") {
    console.error("Paid checkout session for an unknown reservation", session.id);
    return "ignored";
  }
  const reg = res.registration;
  const e = await store.getEvent(reg.eventId);
  if (!e) return "ignored";

  if (res.result === "confirmed") {
    await sendEmail({ to: reg.email, ...rsvpEmail("confirmed", e, reg) });
    if (config.email.organizerInbox) {
      await sendEmail({
        to: config.email.organizerInbox,
        ...organizerNotice(`Seat paid: ${e.title}`, [
          ["Guest", `${reg.firstName} ${reg.lastName}`],
          ["Email", reg.email],
          ["Paid", formatMoney(reg.amountCents ?? 0)],
        ]),
      });
    }
  }
  if (res.result === "no-seat") {
    // The seat was gone by the time the money arrived: give it straight back.
    const refunded = await refundRegistration(reg);
    await sendEmail({ to: reg.email, ...paymentNoSeatEmail(e, reg, refunded.ok) });
    if (config.email.organizerInbox) {
      await sendEmail({
        to: config.email.organizerInbox,
        ...organizerNotice(`Late payment ${refunded.ok ? "refunded" : "NEEDS A REFUND"}: ${e.title}`, [
          ["Guest", `${reg.firstName} ${reg.lastName} <${reg.email}>`],
          ["Amount", formatMoney(reg.amountCents ?? 0)],
          ["What happened", "Their payment arrived after their seat hold ended and the seat had been taken."],
          ["Refund", refunded.ok ? "Issued automatically." : `Not issued: ${refunded.message} Please refund it in your Stripe dashboard.`],
        ]),
      });
    }
  }
  revalidateEventPages(e, reg.token);
  return res.result;
}

/** The guest is back from Stripe: ask Stripe (never trust the link alone). */
export async function verifyReturnedSession(reg: Registration, sessionId: string) {
  if (!isPaymentsConfigured || reg.paymentStatus !== "pending" || !/^cs_[A-Za-z0-9_]+$/.test(sessionId)) return;
  try {
    const session = await retrieveCheckoutSession(sessionId);
    const owner = session.metadata?.registration_id || session.client_reference_id;
    if (owner === reg.id) await confirmFromSession(session);
  } catch (err) {
    console.error("Could not verify the returned checkout session", err);
  }
}

export async function refundRegistration(reg: Registration): Promise<{ ok: true; cents: number } | { ok: false; message: string }> {
  if (reg.paymentStatus === "refunded") return { ok: true, cents: reg.amountCents ?? 0 };
  if (reg.paymentStatus !== "paid" || !reg.stripePaymentIntent) return { ok: false, message: "There's no online payment to refund." };
  if (!isPaymentsConfigured) return { ok: false, message: "Stripe isn't connected." };
  try {
    await refundPayment(reg.stripePaymentIntent, reg.id);
    await (await getStore()).markRefunded(reg.id);
    return { ok: true, cents: reg.amountCents ?? 0 };
  } catch (err) {
    console.error("Refund failed", err);
    return { ok: false, message: err instanceof Error ? err.message : "Stripe refused the refund." };
  }
}
