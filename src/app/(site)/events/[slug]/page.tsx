import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BagIcon } from "@/components/brand/Icons";
import { GoldRule } from "@/components/brand/Ornaments";
import { EventJsonLd } from "@/components/events/EventJsonLd";
import { Invitation, seatsLine } from "@/components/events/Invitation";
import { RsvpForm } from "@/components/forms/RsvpForm";
import { config, isPaymentsConfigured } from "@/lib/config";
import { getPublicEventBySlug, isPaidEvent } from "@/lib/data/store";
import { autoRefundApplies, formatMoney, refundCutoff } from "@/lib/money";
import { releaseHolds } from "@/lib/payments";
import { googleCalendarUrl } from "@/lib/ics";
import { formatDate, formatTime, formatTimeRange } from "@/lib/time";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const e = await getPublicEventBySlug(slug);
  if (!e) return { title: "Event not found" };
  const when = `${formatDate(e.startsAt)}, ${formatTimeRange(e.startsAt, e.endsAt)}`;
  return {
    title: e.title,
    description: `${when}. ${e.description}`.slice(0, 200),
    alternates: { canonical: `/events/${e.slug}` },
    openGraph: { title: `You're invited: ${e.title}`, description: when, images: [e.imageUrl || "/og.png"] },
    robots: e.isSample ? { index: false } : undefined,
  };
}

export default async function EventPage({ params }: Props) {
  const { slug } = await params;
  let e = await getPublicEventBySlug(slug);
  if (!e) notFound();
  if (isPaidEvent(e)) {
    // Seats whose payment hold ran out are offered to the waitlist before we count what's left.
    const swept = await releaseHolds(e.id).catch(() => ({ expired: 0, promoted: 0 }));
    if (swept.expired) e = (await getPublicEventBySlug(slug)) ?? e;
  }

  const canRsvp = e.registrationState === "open" || e.registrationState === "waitlist";
  const paid = isPaidEvent(e);
  const seatPrice = paid ? formatMoney(e.seatPriceCents!) : undefined;
  const paymentsOff = paid && !isPaymentsConfigured;
  const cal = googleCalendarUrl({
    title: e.title,
    description: `${e.description}\n\n${config.siteUrl}/events/${e.slug}`,
    startsAt: e.startsAt,
    endsAt: e.endsAt,
    location: e.publicLocation || "Traverse Mountain, Lehi, Utah",
  });

  return (
    <>
      <EventJsonLd event={e} />
      <nav aria-label="Breadcrumb" className="mx-auto max-w-6xl px-5 pt-6 sm:px-8">
        <ol className="flex gap-2 text-[0.72rem] font-medium tracking-[0.18em] text-navy-soft uppercase">
          <li><Link href="/events" className="underline decoration-champagne underline-offset-4 hover:text-navy">Events</Link></li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="truncate text-navy">{e.title}</li>
        </ol>
      </nav>

      <div className="mx-auto grid max-w-6xl gap-14 px-5 pb-10 pt-8 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16 lg:pt-12">
        <div className="space-y-10">
          {e.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={e.imageUrl} alt="" className="frame-single aspect-[16/9] w-full object-cover p-1.5" />
          )}
          <Invitation event={e} headingLevel="h1" showActions={false} />

          {e.whatToBring && (
            <section aria-labelledby="bring" className="mx-auto max-w-xl">
              <h2 id="bring" className="flex items-center gap-3 font-sans text-[0.78rem] font-semibold tracking-[0.2em] uppercase">
                <BagIcon /> What to bring
              </h2>
              <p className="mt-3 whitespace-pre-line text-navy-soft">{e.whatToBring}</p>
            </section>
          )}

          <section aria-labelledby="extras" className="mx-auto max-w-xl text-center">
            <h2 id="extras" className="sr-only">Calendar and printing</h2>
            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
              <a href={`/api/events/${e.slug}/ics`} className="btn btn-quiet">Apple / Outlook calendar</a>
              <a href={cal} target="_blank" rel="noopener noreferrer" className="btn btn-quiet">
                Google Calendar<span className="sr-only"> (opens in a new tab)</span>
              </a>
              <Link href={`/events/${e.slug}/invitation`} className="btn btn-quiet">Printable invitation</Link>
            </div>
            <p className="mt-4 text-xs text-navy-soft">All times are Mountain Time (Utah).</p>
          </section>
        </div>

        <aside id="rsvp" aria-labelledby="rsvp-title" className="scroll-mt-28 lg:sticky lg:top-28 lg:self-start">
          <div className="bg-paper p-[7px] shadow-[0_24px_50px_-40px_rgb(5_38_67/0.4)] ring-1 ring-champagne">
          <div className="border border-champagne/60 px-5 py-9 sm:px-8">
            <p className="script text-center text-[2.2rem] leading-none text-mountain">Kindly reply</p>
            <h2 id="rsvp-title" className="mt-1 text-center text-[2.4rem]">{e.registrationState === "waitlist" ? "Join the Waitlist" : "RSVP"}</h2>
            <GoldRule className="mt-4" width="w-14" />
            <p className="mt-4 text-center text-sm font-semibold tracking-[0.12em] text-sage-deep uppercase">{seatsLine(e)}</p>
            {paid && (
              <p className="mt-2 text-center font-[family-name:var(--font-display)] text-[1.35rem] text-navy">{seatPrice} <span className="text-base italic text-navy-soft">per seat</span></p>
            )}
            <div className="mt-7">
              {canRsvp && paymentsOff ? (
                <div className="text-center text-navy-soft">
                  <p>Online payment for this gathering isn&rsquo;t set up yet, so seats can&rsquo;t be reserved here just yet.</p>
                  <p className="mt-3">Please check back soon, or send us a note.</p>
                  <Link href="/contact" className="btn btn-secondary mt-6">Contact us</Link>
                </div>
              ) : canRsvp ? (
                <RsvpForm eventId={e.id} eventTitle={e.title} waitlist={e.registrationState === "waitlist"} seatPrice={seatPrice} dateLine={`${formatDate(e.startsAt)} · ${formatTimeRange(e.startsAt, e.endsAt)}`} />
              ) : (
                <div className="text-center text-navy-soft">
                  <p>
                    {e.registrationState === "cancelled"
                      ? "We're sorry: this gathering has been cancelled."
                      : e.registrationState === "full"
                        ? "Every seat is taken for this one."
                        : "RSVPs for this gathering have closed."}
                  </p>
                  <p className="mt-3">Join the club to hear about the next one.</p>
                  <Link href="/join" className="btn btn-primary mt-6">Join the Club</Link>
                </div>
              )}
            </div>
          </div>
          </div>
          <div className="mt-5 space-y-2 text-center text-sm text-navy-soft">
            {paid && (
              <p>
                Seats are paid by card through Stripe; card details never touch this website.{" "}
                {e.refundOnCancel
                  ? autoRefundApplies(e)
                    ? `Cancel by ${formatDate(refundCutoff(e))} at ${formatTime(refundCutoff(e))} for a full refund.`
                    : "The automatic refund window for this gathering has closed."
                  : "Cancelling doesn't refund automatically; please contact us."}
              </p>
            )}
            <p>When a gathering is at a private home, the address is shared only with confirmed guests.</p>
          </div>
        </aside>
      </div>
    </>
  );
}
