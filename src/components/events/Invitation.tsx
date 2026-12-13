import Link from "next/link";
import { CornerFloral } from "@/components/brand/Botanicals";
import { CalendarIcon, ClockIcon, LevelIcon, PinIcon, SeatIcon, TagIcon } from "@/components/brand/Icons";
import { GoldRule, Mountains } from "@/components/brand/Ornaments";
import { isPaidEvent } from "@/lib/data/paid";
import { formatMoney } from "@/lib/money";
import { EXPERIENCE_LEVELS, type PublicEvent } from "@/lib/types";
import { formatDate, formatTimeRange, formatDateTime } from "@/lib/time";

export function seatsLine(e: PublicEvent) {
  switch (e.registrationState) {
    case "open":
      return e.seatsLeft === 1 ? "One seat left" : `${e.seatsLeft} of ${e.capacity} seats available`;
    case "waitlist":
      return "Every seat is taken · waitlist open";
    case "full":
      return "Every seat is taken";
    case "closed":
      return "RSVPs are closed";
    case "past":
      return "This gathering has passed";
    case "cancelled":
      return "This gathering has been cancelled";
  }
}

export function rsvpLabel(e: PublicEvent) {
  return e.registrationState === "waitlist" ? "Join the Waitlist" : "RSVP";
}

export function SampleStamp({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-block -rotate-6 border border-antique px-2.5 py-1 text-[0.62rem] font-semibold tracking-[0.22em] text-antique uppercase ${className}`}>
      Sample event
    </span>
  );
}

function Detail({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 text-navy">{icon}</span>
      <div>
        <dt className="text-[0.66rem] font-semibold tracking-[0.2em] text-navy-soft uppercase">{label}</dt>
        <dd className="text-[1rem] leading-snug text-ink">{children}</dd>
      </div>
    </div>
  );
}

/**
 * An event presented as a printed invitation: double gold rule, floral
 * corners, watercolor peaks and script "You're Invited!".
 */
export function Invitation({ event: e, headingLevel = "h3", showActions = true, tilt = false }: { event: PublicEvent; headingLevel?: "h1" | "h2" | "h3"; showActions?: boolean; tilt?: boolean }) {
  const H = headingLevel;
  const canRsvp = e.registrationState === "open" || e.registrationState === "waitlist";
  return (
    <article
      className={`frame-double relative mx-auto w-full max-w-xl px-6 pb-10 pt-8 text-center sm:px-12 sm:pb-12 ${tilt ? "lg:rotate-[0.8deg]" : ""}`}
      aria-labelledby={`inv-${e.id}`}
    >
      <CornerFloral className="pointer-events-none absolute -left-3 -top-3 h-24 w-24 sm:h-28 sm:w-28" />
      <CornerFloral className="pointer-events-none absolute -bottom-3 -right-3 h-24 w-24 rotate-180 sm:h-28 sm:w-28" />
      {e.isSample && <SampleStamp className="absolute right-6 top-6" />}

      <Mountains variant="crest" className="mx-auto h-auto w-40 sm:w-48" />
      <p className="script -mt-1 text-[2.9rem] leading-none text-navy sm:text-[3.4rem]">You&rsquo;re Invited!</p>
      <H id={`inv-${e.id}`} className="mt-4 text-[1.7rem] font-semibold tracking-[0.06em] uppercase sm:text-[2rem]">
        {e.title}
      </H>
      <GoldRule className="mt-4" width="w-24" />

      {e.description && <p className="mx-auto mt-5 max-w-md text-[0.98rem] leading-relaxed text-navy-soft">{e.description}</p>}

      <dl className="mx-auto mt-7 grid max-w-md gap-4 text-left sm:grid-cols-2">
        <Detail icon={<CalendarIcon />} label="Date">{formatDate(e.startsAt)}</Detail>
        <Detail icon={<ClockIcon />} label="Time">{formatTimeRange(e.startsAt, e.endsAt)}</Detail>
        <Detail icon={<PinIcon />} label="Location">
          {e.publicLocation && <span className="block">{e.publicLocation}</span>}
          <span className={e.publicLocation ? "block text-[0.85rem] italic text-navy-soft" : "block"}>Address sent once you register</span>
        </Detail>
        <Detail icon={<SeatIcon />} label="Seats">{seatsLine(e)}</Detail>
        <Detail icon={<LevelIcon />} label="Who it's for">{EXPERIENCE_LEVELS[e.experienceLevel]}</Detail>
        {(isPaidEvent(e) || e.price) && (
          <Detail icon={<TagIcon />} label="Cost">
            {isPaidEvent(e) && <>{formatMoney(e.seatPriceCents!)} per seat, paid online when you reserve</>}
            {isPaidEvent(e) && e.price && <br />}
            {e.price}
          </Detail>
        )}
      </dl>
      {e.rsvpDeadline && canRsvp && (
        <p className="mt-5 text-sm italic text-navy-soft">Kindly reply by {formatDateTime(e.rsvpDeadline)}</p>
      )}

      {showActions && (
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          {canRsvp ? (
            <Link href={`/events/${e.slug}#rsvp`} className="btn btn-primary w-full sm:w-auto">
              {rsvpLabel(e)}
            </Link>
          ) : null}
          <Link href={`/events/${e.slug}`} className="btn btn-secondary w-full sm:w-auto">
            Event details
          </Link>
        </div>
      )}
      <p className="mt-8 font-[family-name:var(--font-display)] text-lg italic text-navy">
        Mahjong <span className="text-antique">·</span> Friends <span className="text-antique">·</span> Fun
      </p>
    </article>
  );
}
