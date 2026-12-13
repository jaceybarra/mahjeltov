import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CornerFloral } from "@/components/brand/Botanicals";
import { CalendarIcon, ClockIcon, PinIcon } from "@/components/brand/Icons";
import { GoldRule, Mountains } from "@/components/brand/Ornaments";
import { payForReservation } from "@/app/actions";
import { SubmitButton } from "@/components/forms/Fields";
import { isPaymentsConfigured } from "@/lib/config";
import { getStore, hasActiveHold, registrationState } from "@/lib/data/store";
import { autoRefundApplies, formatMoney, refundCutoff } from "@/lib/money";
import { releaseHolds, verifyReturnedSession } from "@/lib/payments";
import { formatDate, formatDateTime, formatTimeRange } from "@/lib/time";
import { CancelReservation } from "./CancelReservation";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your Reservation", robots: { index: false, follow: false } };

/**
 * A guest's private reservation page. The token in the link is the only
 * key; it is long and random, so it can't be guessed.
 */
export default async function ReservationPage({
  params, searchParams,
}: { params: Promise<{ token: string }>; searchParams: Promise<{ session_id?: string; checkout?: string }> }) {
  const { token } = await params;
  const { session_id: sessionId, checkout } = await searchParams;
  if (!/^[a-f0-9]{48}$/.test(token)) notFound();
  const store = await getStore();
  let reg = await store.getRegistrationByToken(token);
  if (!reg) notFound();
  // Back from Stripe: ask Stripe whether it's paid (the link alone proves nothing).
  if (sessionId) await verifyReturnedSession(reg, sessionId);
  if (reg.status === "pending_payment") await releaseHolds(reg.eventId).catch(() => undefined);
  reg = (await store.getRegistrationByToken(token))!;
  const e = await store.getEvent(reg.eventId);
  if (!e) notFound();

  const counts = await store.seatCounts();
  const c = counts[e.id];
  const state = registrationState(e, (c?.confirmed ?? 0) + (c?.held ?? 0));
  const held = hasActiveHold(reg);
  const lapsed = reg.status === "expired" || (reg.status === "pending_payment" && !held);
  const justPaid = Boolean(sessionId) && reg.paymentStatus === "paid";
  const confirming = Boolean(sessionId) && held && reg.paymentStatus === "pending";
  const amount = formatMoney(reg.amountCents ?? e.seatPriceCents ?? 0);
  const refundNote =
    reg.paymentStatus !== "paid"
      ? undefined
      : autoRefundApplies(e)
        ? `Your ${amount} will be refunded to your card automatically.`
        : `Cancelling won't refund your ${amount} automatically; the organizer will be told and will be in touch.`;
  const ended = state === "past";
  const showAddress = reg.status === "confirmed" && e.shareLocationOnConfirm && Boolean(e.privateLocation) && e.status !== "cancelled";
  const waitlistPosition =
    reg.status === "waitlisted"
      ? (await store.listRegistrations(e.id)).filter((r) => r.status === "waitlisted").findIndex((r) => r.id === reg.id) + 1
      : 0;

  const heading = e.status === "cancelled"
    ? "This gathering was cancelled"
    : confirming ? "Confirming your payment…"
    : justPaid ? "Paid & confirmed!"
    : reg.status === "confirmed" ? "You're on the guest list"
    : held ? "Your seat is held"
    : lapsed ? "Your seat hold has ended"
    : reg.status === "waitlisted" ? "You're on the waitlist" : "Reservation cancelled";

  return (
    <div className="mx-auto max-w-2xl px-5 pb-10 pt-10 sm:px-8">
      <article className="frame-double relative px-6 pb-12 pt-10 text-center sm:px-12" aria-labelledby="res-title">
        <CornerFloral className="pointer-events-none absolute -left-3 -top-3 h-24 w-24" />
        <CornerFloral className="pointer-events-none absolute -bottom-3 -right-3 h-24 w-24 rotate-180" />
        <Mountains variant="crest" className="mx-auto h-auto w-44" />
        <p className="eyebrow mt-2 text-antique">Reservation for {reg.firstName} {reg.lastName}</p>
        <h1 id="res-title" className="mt-3 text-[2.3rem] sm:text-[2.8rem]">{heading}</h1>
        <GoldRule className="mt-4" width="w-16" />
        {held && !confirming && e.status !== "cancelled" && (
          <div className="mx-auto mt-5 max-w-md">
            {checkout === "cancelled" && <p className="mb-3 text-navy-soft">Payment wasn&rsquo;t finished, and you haven&rsquo;t been charged.</p>}
            {checkout === "error" && <p role="alert" className="mb-3 text-danger">We couldn&rsquo;t open the payment page just now. Please try again in a moment.</p>}
            <p className="text-navy-soft">
              Pay <strong className="text-navy">{amount}</strong> by <strong className="text-navy">{formatDateTime(reg.holdExpiresAt!)}</strong> (Mountain Time) to make the seat yours. After that, it goes to the next person waiting.
            </p>
            {isPaymentsConfigured ? (
              <form action={payForReservation} className="mt-6">
                <input type="hidden" name="token" value={token} />
                <SubmitButton pendingText="Opening secure checkout…" className="btn btn-primary">Pay {amount} &amp; confirm</SubmitButton>
              </form>
            ) : (
              <p className="mt-4 text-sm text-danger">Online payment isn&rsquo;t available right now. Please contact us.</p>
            )}
            <p className="mt-3 text-xs text-navy-soft">You&rsquo;ll pay on Stripe&rsquo;s secure page. Card details never touch this website.</p>
          </div>
        )}
        {confirming && (
          <div className="mx-auto mt-5 max-w-md text-navy-soft">
            <p>Stripe is confirming your payment. This usually takes a few seconds.</p>
            <Link href={`/rsvp/${token}`} className="btn btn-secondary mt-5">Check again</Link>
          </div>
        )}
        {lapsed && e.status !== "cancelled" && (
          <div className="mx-auto mt-5 max-w-md text-navy-soft">
            <p>Payment wasn&rsquo;t completed in time, so the seat went back to the club. You have not been charged.</p>
            {(state === "open" || state === "waitlist") && (
              <Link href={`/events/${e.slug}#rsvp`} className="btn btn-primary mt-5">{state === "open" ? "Reserve again" : "Join the waitlist"}</Link>
            )}
          </div>
        )}
        {reg.paymentStatus === "paid" && (
          <p className="mt-4 text-navy-soft">
            Paid <strong className="text-navy">{amount}</strong>{reg.paidAt ? ` on ${formatDate(reg.paidAt)}` : ""}, by card through Stripe.
            {reg.status === "cancelled" && " This payment wasn't refunded automatically; the organizer will be in touch."}
          </p>
        )}
        {reg.paymentStatus === "refunded" && (
          <p className="mt-4 text-navy-soft">Your {amount} refund has been issued. Refunds usually take 5 to 10 business days to appear on your card.</p>
        )}
        {waitlistPosition > 0 && (
          <p className="mt-4 text-navy-soft">You&rsquo;re <strong className="text-navy">number {waitlistPosition}</strong> on the waitlist. If a seat opens, you&rsquo;ll be moved in automatically.</p>
        )}

        <h2 className="mt-8 font-[family-name:var(--font-display)] text-2xl uppercase tracking-[0.06em]">{e.title}</h2>
        <dl className="mx-auto mt-6 max-w-sm space-y-4 text-left">
          <div className="flex gap-3"><CalendarIcon className="mt-0.5 h-5 w-5 text-navy" /><div><dt className="sr-only">Date</dt><dd>{formatDate(e.startsAt)}</dd></div></div>
          <div className="flex gap-3"><ClockIcon className="mt-0.5 h-5 w-5 text-navy" /><div><dt className="sr-only">Time</dt><dd>{formatTimeRange(e.startsAt, e.endsAt)} <span className="text-navy-soft">(Mountain Time)</span></dd></div></div>
          <div className="flex gap-3">
            <PinIcon className="mt-0.5 h-5 w-5 text-navy" />
            <div>
              <dt className="sr-only">Location</dt>
              <dd className="whitespace-pre-line">{showAddress ? e.privateLocation : `${e.publicLocation ? `${e.publicLocation}. ` : ""}${reg.status === "confirmed" ? "The host will share the address with you directly." : "The address is sent once your seat is confirmed."}`}</dd>
              {showAddress && <p className="mt-1 text-xs text-navy-soft">Shared just with you. Please keep it private, as it&rsquo;s someone&rsquo;s home.</p>}
            </div>
          </div>
        </dl>
        {e.whatToBring && reg.status !== "cancelled" && (
          <p className="mx-auto mt-6 max-w-sm whitespace-pre-line text-left text-sm text-navy-soft"><span className="field-label !mb-1">Bring</span>{e.whatToBring}</p>
        )}

        {(reg.status === "confirmed" || reg.status === "waitlisted") && e.status !== "cancelled" && !ended && !confirming && (
          <div className="mt-9 flex flex-col items-center gap-4">
            <a href={`/api/rsvp/${token}/ics`} className="btn btn-primary">Add to my calendar</a>
            <CancelReservation token={token} waitlisted={reg.status === "waitlisted"} refundNote={refundNote} />
          </div>
        )}
        {held && !confirming && e.status !== "cancelled" && (
          <div className="mt-6 flex flex-col items-center"><CancelReservation token={token} held /></div>
        )}
        {reg.paymentStatus === "paid" && reg.status === "confirmed" && e.refundOnCancel && autoRefundApplies(e) && !ended && (
          <p className="mt-4 text-xs text-navy-soft">Cancel by {formatDateTime(refundCutoff(e))} for a full refund.</p>
        )}
        {(reg.status === "cancelled" || e.status === "cancelled") && (
          <Link href="/events" className="btn btn-secondary mt-9">See upcoming events</Link>
        )}
      </article>
      <p className="mt-6 text-center text-sm text-navy-soft">
        Questions? <Link href="/contact" className="underline decoration-champagne underline-offset-4">Send us a note</Link>.
      </p>
    </div>
  );
}
