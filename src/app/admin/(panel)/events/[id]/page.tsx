import Link from "next/link";
import { notFound } from "next/navigation";
import { refundGuest, restoreEvent, setRegistration } from "@/app/admin/actions";
import { CancelEventPanel } from "@/components/admin/CancelEventPanel";
import { EventForm } from "@/components/admin/EventForm";
import { eventToFormValues } from "@/components/admin/event-values";
import { AdminTitle, Badge, Empty, Notice, Panel } from "@/components/admin/ui";
import { isPaymentsConfigured } from "@/lib/config";
import { getStore, hasActiveHold, isPaidEvent, registrationState } from "@/lib/data/store";
import { formatMoney } from "@/lib/money";
import { releaseHolds } from "@/lib/payments";
import { formatDate, formatDateTime, formatShortDate, formatTimeRange } from "@/lib/time";
import { PLAYER_EXPERIENCE, type Registration } from "@/lib/types";

export const metadata = { title: "Manage event" };

export default async function ManageEvent({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; refund?: string }> }) {
  const { id } = await params;
  const { saved, refund } = await searchParams;
  const store = await getStore();
  const e = await store.getEvent(id);
  if (!e) notFound();
  await releaseHolds(id); // seats whose payment hold ran out go to the waitlist
  const regs = await store.listRegistrations(id);
  const paidEvent = isPaidEvent(e);
  const confirmed = regs.filter((r) => r.status === "confirmed");
  const holding = regs.filter((r) => hasActiveHold(r));
  const waitlisted = regs.filter((r) => r.status === "waitlisted");
  const cancelled = regs.filter((r) => r.status === "cancelled" || r.status === "expired" || (r.status === "pending_payment" && !hasActiveHold(r)));
  const state = registrationState(e, confirmed.length + holding.length);
  const collected = regs.filter((r) => r.paymentStatus === "paid").reduce((n, r) => n + (r.amountCents ?? 0), 0);
  const refundedCount = regs.filter((r) => r.paymentStatus === "refunded").length;
  const paidCount = regs.filter((r) => r.paymentStatus === "paid").length;

  return (
    <>
      <p className="mb-4 text-sm"><Link href="/admin/events" className="text-navy underline decoration-champagne underline-offset-4">← All events</Link></p>
      {saved === "created" && <Notice>Your event has been created{e.status === "published" ? " and is live on the website" : " as a draft"}.</Notice>}
      {saved === "restored" && <Notice>The event is published again.</Notice>}
      {refund === "ok" && <Notice>The refund was issued through Stripe. It usually reaches the guest&rsquo;s card in 5 to 10 business days.</Notice>}
      {refund === "failed" && <Notice tone="error">The refund didn&rsquo;t go through. Please refund it from your Stripe dashboard (Payments → the payment → Refund).</Notice>}
      {paidEvent && !isPaymentsConfigured && (
        <Notice tone="error">This event has a seat price, but Stripe isn&rsquo;t connected yet, so the RSVP form isn&rsquo;t taking reservations. Add the Stripe keys (see the setup guide) or remove the price.</Notice>
      )}
      <AdminTitle
        title={e.title}
        intro={<>{formatDate(e.startsAt)} · {formatTimeRange(e.startsAt, e.endsAt)} {e.status === "cancelled" && <Badge tone="danger">Cancelled</Badge>} {e.status === "draft" && <Badge tone="muted">Draft (hidden)</Badge>}</>}
        actions={
          <>
            {e.status !== "draft" && <Link href={`/events/${e.slug}`} target="_blank" className="btn btn-secondary">View on website<span className="sr-only"> (opens in a new tab)</span></Link>}
            <Link href={`/admin/events/new?from=${e.id}`} className="btn btn-secondary">Duplicate</Link>
            <Link href={`/events/${e.slug}/invitation`} target="_blank" className="btn btn-quiet">Print invitation</Link>
          </>
        }
      />

      <div className={`grid gap-4 ${paidEvent ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-3"}`}>
        <Box label="Seats taken" value={`${confirmed.length + holding.length} / ${e.capacity}`} />
        <Box label="On the waitlist" value={String(waitlisted.length)} />
        <Box label="RSVPs" value={state === "open" ? "Open" : state === "waitlist" ? "Full · waitlist open" : state === "full" ? "Full" : state === "past" ? "Event has passed" : state === "cancelled" ? "Cancelled" : "Closed"} />
        {paidEvent && <Box label={`Collected${refundedCount ? ` · ${refundedCount} refunded` : ""}`} value={formatMoney(collected)} />}
      </div>
      {paidEvent && (
        <p className="mt-3 text-sm text-navy-soft">
          {formatMoney(e.seatPriceCents!)} per seat. &ldquo;Collected&rdquo; is before Stripe&rsquo;s fees; see exact payouts in your Stripe dashboard.
        </p>
      )}

      <Panel title={`Guest list (${confirmed.length})`} className="mt-8">
        <div className="mb-4 flex flex-wrap gap-3">
          <a href={`/admin/export/registrations?event=${e.id}`} className="btn btn-secondary !min-h-10 !px-4">Download guest list (CSV)</a>
        </div>
        {confirmed.length ? <RegTable regs={confirmed} eventId={e.id} paidEvent={paidEvent} /> : <Empty>No one has RSVP&rsquo;d yet.</Empty>}
      </Panel>

      {(paidEvent || holding.length > 0) && (
        <Panel title={`Seats held for payment (${holding.length})`} className="mt-8">
          <p className="mb-4 text-sm text-navy-soft">These guests have a seat held while they pay. If they don&rsquo;t pay in time, the seat goes to the next person waiting. You can confirm someone who paid you another way.</p>
          {holding.length ? <RegTable regs={holding} eventId={e.id} paidEvent={paidEvent} holding /> : <Empty>No seats are being held right now.</Empty>}
        </Panel>
      )}

      <Panel title={`Waitlist (${waitlisted.length})`} className="mt-8">
        <p className="mb-4 text-sm text-navy-soft">
          {paidEvent
            ? "When a seat opens, the first person here is held a seat for a day and emailed a payment link. You can also offer a seat yourself, or confirm someone who paid another way, even if that adds a chair."
            : "When a guest cancels, the first person here is moved in automatically and emailed. You can also give someone a seat yourself, even if that adds a chair."}
        </p>
        {waitlisted.length ? <RegTable regs={waitlisted} eventId={e.id} paidEvent={paidEvent} waitlist /> : <Empty>The waitlist is empty.</Empty>}
      </Panel>

      {cancelled.length > 0 && (
        <details className="mt-8 border border-champagne/70 bg-paper p-5">
          <summary className="cursor-pointer font-sans text-[0.8rem] font-semibold tracking-[0.2em] uppercase">Cancelled &amp; expired ({cancelled.length})</summary>
          <div className="mt-4"><RegTable regs={cancelled} eventId={e.id} paidEvent={paidEvent} cancelledList /></div>
        </details>
      )}

      <h2 className="mt-14 text-[2rem]">Edit details</h2>
      <p className="mb-6 text-navy-soft">Changes go live as soon as you save. If you add seats, waiting guests are moved in automatically.</p>
      <div className="max-w-3xl"><EventForm mode="edit" initial={eventToFormValues(e)} paymentsReady={isPaymentsConfigured} /></div>

      <div className="mt-14 max-w-3xl">
        {e.status === "cancelled" ? (
          <Panel title="This event is cancelled">
            <form action={restoreEvent}>
              <input type="hidden" name="id" value={e.id} />
              <button type="submit" className="btn btn-secondary">Publish it again</button>
            </form>
          </Panel>
        ) : (
          <CancelEventPanel id={e.id} guestCount={confirmed.length + waitlisted.length + holding.length} paidCount={paidCount} />
        )}
      </div>
    </>
  );
}

function Box({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-champagne/70 bg-paper p-5">
      <p className="text-[0.72rem] font-semibold tracking-[0.2em] text-navy-soft uppercase">{label}</p>
      <p className="nums mt-1 font-[family-name:var(--font-display)] text-3xl text-navy">{value}</p>
    </div>
  );
}

function PaymentBadge({ r, paidEvent }: { r: Registration; paidEvent: boolean }) {
  if (r.paymentStatus === "paid") return <Badge tone="sage">Paid {formatMoney(r.amountCents ?? 0)}</Badge>;
  if (r.paymentStatus === "refunded") return <Badge tone="muted">Refunded {formatMoney(r.amountCents ?? 0)}</Badge>;
  if (r.status === "pending_payment" && r.holdExpiresAt) return <Badge tone="navy">Held until {formatDateTime(r.holdExpiresAt)}</Badge>;
  if (r.status === "expired") return <Badge tone="muted">Hold expired, not paid</Badge>;
  if (paidEvent && r.status === "confirmed") return <Badge tone="muted">Not paid online</Badge>;
  return null;
}

function RegTable({ regs, eventId, paidEvent, waitlist, holding, cancelledList }: { regs: Registration[]; eventId: string; paidEvent: boolean; waitlist?: boolean; holding?: boolean; cancelledList?: boolean }) {
  return (
    <ol className="divide-y divide-champagne/50">
      {regs.map((r, i) => (
        <li key={r.id} className="grid gap-3 py-4 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <p className="font-medium text-ink">
              {waitlist && <span className="nums mr-2 text-antique">#{i + 1}</span>}
              {r.firstName} {r.lastName}
              {r.experience && <span className="ml-2 text-sm font-normal text-navy-soft">· {PLAYER_EXPERIENCE[r.experience]}</span>}
              <span className="ml-2 align-middle"><PaymentBadge r={r} paidEvent={paidEvent} /></span>
            </p>
            <p className="text-sm text-navy-soft">
              <a href={`mailto:${r.email}`} className="underline decoration-champagne underline-offset-4">{r.email}</a>
              {r.phone && <> · <a href={`tel:${r.phone}`} className="underline decoration-champagne underline-offset-4">{r.phone}</a></>}
              {" "}· RSVP&rsquo;d {formatShortDate(r.createdAt)}
            </p>
            {r.note && <p className="mt-1 text-sm italic text-ink/80">“{r.note}”</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            {waitlist && paidEvent && <StatusButton r={r} eventId={eventId} status="offer" label="Offer seat (send payment link)" />}
            {waitlist && <StatusButton r={r} eventId={eventId} status="confirmed" label={paidEvent ? "Confirm (paid another way)" : "Give a seat"} quiet={paidEvent} />}
            {holding && <StatusButton r={r} eventId={eventId} status="confirmed" label="Confirm (paid another way)" quiet />}
            {cancelledList && <StatusButton r={r} eventId={eventId} status="waitlisted" label="Restore to waitlist" />}
            {!cancelledList && <StatusButton r={r} eventId={eventId} status="cancelled" label={waitlist ? "Remove" : holding ? "Release seat" : "Cancel RSVP"} quiet />}
            {r.paymentStatus === "paid" && <RefundButton r={r} eventId={eventId} />}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Two clicks, so a refund is never issued by accident. */
function RefundButton({ r, eventId }: { r: Registration; eventId: string }) {
  return (
    <details className="relative">
      <summary className="btn btn-quiet !min-h-10 !px-4 cursor-pointer list-none">Refund…<span className="sr-only"> {r.firstName} {r.lastName}</span></summary>
      <form action={refundGuest} className="absolute right-0 z-10 mt-2 w-64 border border-champagne bg-paper p-4 text-left shadow-lg">
        <input type="hidden" name="registrationId" value={r.id} />
        <input type="hidden" name="eventId" value={eventId} />
        <p className="text-sm text-ink">Refund {formatMoney(r.amountCents ?? 0)} to {r.firstName}&rsquo;s card? This can&rsquo;t be undone. Their RSVP isn&rsquo;t changed.</p>
        <button type="submit" className="btn btn-primary mt-3 !min-h-10 w-full !px-4">Yes, refund</button>
      </form>
    </details>
  );
}

function StatusButton({ r, eventId, status, label, quiet }: { r: Registration; eventId: string; status: string; label: string; quiet?: boolean }) {
  return (
    <form action={setRegistration}>
      <input type="hidden" name="registrationId" value={r.id} />
      <input type="hidden" name="eventId" value={eventId} />
      <input type="hidden" name="status" value={status} />
      <button type="submit" className={`btn ${quiet ? "btn-quiet" : "btn-secondary"} !min-h-10 !px-4`}>
        {label}<span className="sr-only"> for {r.firstName} {r.lastName}</span>
      </button>
    </form>
  );
}
