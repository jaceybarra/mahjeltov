import { isPaidEvent } from "@/lib/data/paid";
import { formatMoney } from "@/lib/money";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowIcon } from "@/components/brand/Icons";
import { GoldRule } from "@/components/brand/Ornaments";
import { Tile } from "@/components/brand/Tile";
import { EventJsonLd } from "@/components/events/EventJsonLd";
import { SampleStamp, seatsLine } from "@/components/events/Invitation";
import { PageHeader } from "@/components/ui/PageHeader";
import { brand } from "@/content/site";
import { getPastPublicEvents, getUpcomingPublicEvents } from "@/lib/data/store";
import { formatDay, formatMonth, formatTimeRange, formatWeekday } from "@/lib/time";
import { EVENT_TYPES, EXPERIENCE_LEVELS, type PublicEvent } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Upcoming Events",
  description: "Upcoming Mahjletov Monthly Socials and Mahjong gatherings in Traverse Mountain, Lehi, Utah. RSVP online in under a minute.",
  alternates: { canonical: "/events" },
};

const FACE = { "monthly-social": "green-dragon", "learn-to-play": "one-dot", "open-play": "five-dot", special: "flower" } as const;

export default async function EventsPage() {
  const [upcoming, past] = await Promise.all([getUpcomingPublicEvents(), getPastPublicEvents(4)]);

  return (
    <>
      {upcoming.filter((e) => !e.isSample).map((e) => <EventJsonLd key={e.id} event={e} />)}
      <PageHeader
        eyebrow="Events"
        script="You're invited"
        title="Upcoming Gatherings"
        intro={<p>{brand.lines.competition} Choose a gathering, save your seat, and we&rsquo;ll see you at the table.</p>}
      />

      <section aria-label="Upcoming events" className="mx-auto max-w-5xl px-5 sm:px-8">
        {upcoming.length === 0 ? (
          <div className="frame-double mx-auto max-w-xl px-8 py-14 text-center">
            <Tile face="green-dragon" className="mx-auto h-24 w-auto" />
            <p className="script mt-5 text-[2.8rem] leading-none text-navy">New dates coming soon</p>
            <GoldRule className="mt-5" width="w-16" />
            <p className="mx-auto mt-5 max-w-sm text-navy-soft">There are no gatherings on the calendar just now. Join the club and we&rsquo;ll let you know as soon as the next one is posted.</p>
            <Link href="/join" className="btn btn-primary mt-8">Join the Club</Link>
          </div>
        ) : (
          <ol className="space-y-8">
            {upcoming.map((e) => <EventRow key={e.id} e={e} />)}
          </ol>
        )}
      </section>

      {past.length > 0 && (
        <section aria-labelledby="past-title" className="mx-auto mt-24 max-w-3xl px-5 text-center sm:px-8">
          <h2 id="past-title" className="text-[2.2rem]">Recent Gatherings</h2>
          <GoldRule className="mt-4" width="w-16" />
          <ul className="mt-8 divide-y divide-champagne/50 border-y border-champagne/50 text-left">
            {past.map((e) => (
              <li key={e.id} className="flex flex-wrap items-baseline justify-between gap-2 py-4">
                <span className="font-[family-name:var(--font-display)] text-xl text-navy">{e.title}</span>
                <span className="text-sm text-navy-soft">{formatMonth(e.startsAt)} {formatDay(e.startsAt)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function EventRow({ e }: { e: PublicEvent }) {
  const cancelled = e.registrationState === "cancelled";
  return (
    <li className="reveal">
      <article className="frame-double group relative grid gap-6 p-6 sm:grid-cols-[8.5rem_1fr] sm:gap-10 sm:p-9" aria-labelledby={`ev-${e.id}`}>
        {e.isSample && <SampleStamp className="absolute right-[5.5rem] top-9 sm:right-5 sm:top-5" />}
        {/* date card, like a place card on the table */}
        <div className="flex items-center gap-5 sm:flex-col sm:items-center sm:gap-2 sm:border-r sm:border-champagne/60 sm:pr-8 sm:text-center">
          <p className="nums text-center leading-none">
            <span className="block text-[0.7rem] font-semibold tracking-[0.25em] text-antique uppercase">{formatMonth(e.startsAt)}</span>
            <span className="mt-1 block font-[family-name:var(--font-display)] text-[3.6rem] font-semibold text-navy">{formatDay(e.startsAt)}</span>
            <span className="block text-[0.7rem] font-medium tracking-[0.18em] text-navy-soft uppercase">{formatWeekday(e.startsAt)}</span>
          </p>
          <Tile face={FACE[e.eventType]} className="tile-lift-group tile-lift ml-auto h-16 w-auto sm:ml-0 sm:mt-3" />
        </div>
        <div>
          <p className="eyebrow text-[0.68rem] text-antique">{EVENT_TYPES[e.eventType]} · {EXPERIENCE_LEVELS[e.experienceLevel]}</p>
          <h2 id={`ev-${e.id}`} className="mt-2 text-[2rem] leading-tight sm:text-[2.4rem]">
            <Link href={`/events/${e.slug}`} className="after:absolute after:inset-0 hover:italic">
              {e.title}
            </Link>
          </h2>
          <p className="mt-2 text-navy-soft">
            {formatTimeRange(e.startsAt, e.endsAt)} · {e.publicLocation ? `${e.publicLocation} (address sent once you register)` : "Address sent once you register"}
            {isPaidEvent(e) ? ` · ${formatMoney(e.seatPriceCents!)} per seat` : e.price ? ` · ${e.price}` : ""}
          </p>
          {e.description && <p className="mt-3 line-clamp-3 max-w-2xl text-ink/85">{e.description}</p>}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-champagne/50 pt-4">
            <p className={`text-[0.78rem] font-semibold tracking-[0.16em] uppercase ${cancelled ? "text-danger" : e.registrationState === "open" ? "text-sage-deep" : "text-navy-soft"}`}>
              {seatsLine(e)}
            </p>
            <span className="inline-flex items-center gap-2 whitespace-nowrap text-[0.75rem] font-semibold tracking-[0.2em] text-navy uppercase">
              {e.registrationState === "open" ? "Details & RSVP" : e.registrationState === "waitlist" ? "Join the waitlist" : "Details"}
              <ArrowIcon className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
          </div>
        </div>
      </article>
    </li>
  );
}
