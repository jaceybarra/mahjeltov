import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CornerFloral } from "@/components/brand/Botanicals";
import { CalendarIcon, ClockIcon, PinIcon } from "@/components/brand/Icons";
import { GoldRule, Mountains } from "@/components/brand/Ornaments";
import { getStore, registrationState } from "@/lib/data/store";
import { formatDate, formatTimeRange } from "@/lib/time";
import { CancelReservation } from "./CancelReservation";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your Reservation", robots: { index: false, follow: false } };

/**
 * A guest's private reservation page. The token in the link is the only
 * key; it is long and random, so it can't be guessed.
 */
export default async function ReservationPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[a-f0-9]{48}$/.test(token)) notFound();
  const store = await getStore();
  const reg = await store.getRegistrationByToken(token);
  const e = reg && (await store.getEvent(reg.eventId));
  if (!reg || !e) notFound();

  const counts = await store.seatCounts();
  const state = registrationState(e, counts[e.id]?.confirmed ?? 0);
  const ended = state === "past";
  const showAddress = reg.status === "confirmed" && e.shareLocationOnConfirm && Boolean(e.privateLocation) && e.status !== "cancelled";
  const waitlistPosition =
    reg.status === "waitlisted"
      ? (await store.listRegistrations(e.id)).filter((r) => r.status === "waitlisted").findIndex((r) => r.id === reg.id) + 1
      : 0;

  const heading = e.status === "cancelled"
    ? "This gathering was cancelled"
    : reg.status === "confirmed" ? "You're on the guest list" : reg.status === "waitlisted" ? "You're on the waitlist" : "Reservation cancelled";

  return (
    <div className="mx-auto max-w-2xl px-5 pb-10 pt-10 sm:px-8">
      <article className="frame-double relative px-6 pb-12 pt-10 text-center sm:px-12" aria-labelledby="res-title">
        <CornerFloral className="pointer-events-none absolute -left-3 -top-3 h-24 w-24" />
        <CornerFloral className="pointer-events-none absolute -bottom-3 -right-3 h-24 w-24 rotate-180" />
        <Mountains variant="crest" className="mx-auto h-auto w-44" />
        <p className="eyebrow mt-2 text-antique">Reservation for {reg.firstName} {reg.lastName}</p>
        <h1 id="res-title" className="mt-3 text-[2.3rem] sm:text-[2.8rem]">{heading}</h1>
        <GoldRule className="mt-4" width="w-16" />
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

        {reg.status !== "cancelled" && e.status !== "cancelled" && !ended && (
          <div className="mt-9 flex flex-col items-center gap-4">
            <a href={`/api/rsvp/${token}/ics`} className="btn btn-primary">Add to my calendar</a>
            <CancelReservation token={token} waitlisted={reg.status === "waitlisted"} />
          </div>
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
