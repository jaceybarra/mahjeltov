import type { Metadata } from "next";
import Link from "next/link";
import { FloralSpray, Sprig } from "@/components/brand/Botanicals";
import { ArrowIcon } from "@/components/brand/Icons";
import { Wordmark } from "@/components/brand/Logo";
import { GoldRule, Heart, Mountains, Swash } from "@/components/brand/Ornaments";
import { Tableau } from "@/components/brand/Tableau";
import { Tile, type TileFace } from "@/components/brand/Tile";
import { Invitation } from "@/components/events/Invitation";
import { JoinForm } from "@/components/forms/JoinForm";
import { GalleryGrid } from "@/components/gallery/GalleryGrid";
import { GalleryPlaceholder } from "@/components/gallery/GalleryPlaceholder";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { brand, faqs } from "@/content/site";
import { getSiteContent } from "@/lib/content";
import { getStore, getUpcomingPublicEvents } from "@/lib/data/store";
import { formatShortDate } from "@/lib/time";
import type { EventType, PublicEvent } from "@/lib/types";
import { EventJsonLd } from "@/components/events/EventJsonLd";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export const dynamic = "force-dynamic";

const OFFERINGS: { type: EventType; face: TileFace; title: string; text: string }[] = [
  { type: "monthly-social", face: "green-dragon", title: brand.monthlyEvent, text: "Our signature gathering: tables of friends, beautiful tiles, good conversation and a little friendly competition." },
  { type: "learn-to-play", face: "one-dot", title: "Learn to Play", text: "A patient, unhurried introduction to the tiles and the flow of a game, for anyone starting from the very first tile." },
  { type: "open-play", face: "five-dot", title: "Open Play", text: "Relaxed tables for practicing, trying new hands and simply enjoying the game together." },
  { type: "special", face: "flower", title: "Special Gatherings", text: "The occasional celebration, holiday table or something a little out of the ordinary." },
];

export default async function HomePage() {
  const [events, content, photos] = await Promise.all([
    getUpcomingPublicEvents(),
    getSiteContent(),
    getStore().then((s) => s.listPhotos()),
  ]);
  const next = events.find((e) => e.eventType === "monthly-social" && e.status === "published") ?? events.find((e) => e.status === "published");
  const nextByType = (t: EventType): PublicEvent | undefined => events.find((e) => e.eventType === t && e.status === "published");

  return (
    <>
      {next && !next.isSample && <EventJsonLd event={next} />}

      {/* ============================ HERO ============================ */}
      {/* The board's wordmark card, enlarged into the opening of the site:
          crest over script name, gold-flanked club name, tagline, heart. */}
      <section aria-labelledby="hero-title" className="relative overflow-hidden pt-8 sm:pt-14">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[44rem] bg-[radial-gradient(60%_55%_at_50%_38%,rgb(228_236_243/0.9),transparent_75%)]" />

        <div className="relative mx-auto max-w-[52rem] px-4 sm:px-8">
          <div className="anim-rise relative bg-paper/90 p-[7px] shadow-[0_30px_60px_-40px_rgb(5_38_67/0.35)] ring-1 ring-champagne sm:p-[9px]">
            <div className="relative border border-champagne/70 px-5 pb-12 pt-8 text-center sm:px-14 sm:pb-14 sm:pt-10">
              <Sprig className="pointer-events-none absolute -right-10 top-20 hidden h-[19rem] w-auto rotate-[6deg] sm:block lg:-right-24" />
              <Mountains variant="crest" priority className="anim-mountains mx-auto h-auto w-[78%] max-w-[23rem]" sizes="(max-width: 640px) 78vw, 368px" />
              <h1 id="hero-title" className="relative -mt-3 sm:-mt-5">
                <Wordmark className="anim-ink delay-1 text-[4.6rem] leading-[1.12] xs:text-[5.4rem] sm:text-[7.6rem] lg:text-[8.6rem]" />
                <span className="sr-only"> · {brand.fullName}</span>
              </h1>
              <div className="anim-rise delay-2 mt-1 flex items-center justify-center gap-3 sm:gap-5">
                <span aria-hidden="true" className="draw-line hidden h-px w-8 shrink-0 bg-champagne xs:block sm:w-20" style={{ transformOrigin: "right" }} />
                <p className="eyebrow-lg text-[0.78rem] leading-[1.9] text-navy sm:text-[1.05rem]">Traverse Mountain<br />Mahjong Club</p>
                <span aria-hidden="true" className="draw-line hidden h-px w-8 shrink-0 bg-champagne xs:block sm:w-20" style={{ transformOrigin: "left" }} />
              </div>
              <p className="anim-rise delay-3 mx-auto mt-5 font-[family-name:var(--font-display)] text-[1.6rem] italic leading-[1.25] text-navy sm:text-[2.15rem]">
                Good Fortune. Great Friends.
                <br />
                Beautiful Tiles.
              </p>
              <Heart className="anim-rise delay-3 mx-auto mt-4 h-3.5 w-3.5" />
              <p className="anim-rise delay-4 mx-auto mt-6 max-w-md text-[1.02rem] leading-relaxed text-navy-soft">{content.heroIntro}</p>
              <div className="anim-rise delay-5 mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
                <Link href="/join" className="btn btn-primary w-full max-w-[17rem] sm:w-auto">Join the Club</Link>
                <Link href="/events" className="btn btn-secondary w-full max-w-[17rem] sm:w-auto">Upcoming Events</Link>
              </div>
            </div>
          </div>
        </div>

        {/* the horizon: Traverse Mountain behind, tiles resting in front */}
        <div className="relative -mt-10 sm:-mt-20">
          <Mountains variant="panorama" priority className="fade-x mx-auto h-auto w-[180%] max-w-none -translate-x-[22%] opacity-75 sm:w-full sm:max-w-[90rem] sm:translate-x-0" sizes="(max-width: 640px) 180vw, 1440px" />
          <div className="absolute inset-x-0 bottom-[6%] mx-auto flex max-w-4xl items-end justify-center gap-6 px-5 sm:bottom-[4%]">
            <Tableau variant="trio" className="anim-rise delay-5 h-auto w-[78%] max-w-[26rem]" />
          </div>
        </div>
        <p className="relative mx-auto -mt-2 mb-4 max-w-md px-5 text-center sm:-mt-4">
          <Swash className="script text-[1.75rem] leading-tight text-navy sm:text-[2.1rem]">
            There&rsquo;s a seat for you at our table.
          </Swash>
        </p>
      </section>

      {/* ======================= UPCOMING SOCIAL ======================= */}
      <section aria-labelledby="next-title" className="relative py-20 sm:py-28">
        <div aria-hidden="true" className="absolute inset-0 border-y border-champagne/40 bg-mist/60" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 sm:px-8 lg:grid-cols-[1fr_1.15fr] lg:gap-20">
          <div className="reveal text-center lg:text-left">
            <p className="eyebrow text-antique">Mark your calendar</p>
            <h2 id="next-title" className="mt-3 text-[2.5rem] sm:text-[3.2rem]">
              {next ? <>The Next <span className="italic">Gathering</span></> : <>The Next Social Is Being Planned</>}
            </h2>
            <GoldRule className="mt-5 lg:!justify-start" width="w-20" />
            <p className="lede mt-6">
              {next
                ? "A little friendly competition. A lot of good company. RSVP to save your seat, and if the tables are full, join the waitlist. You'll move in automatically if a seat opens."
                : "Our next Mahjletov Monthly Social will be posted here soon. Join the club and you'll be among the first to hear when RSVPs open."}
            </p>
            {events.length > 1 && (
              <div className="mt-8">
                <p className="field-label">Also coming up</p>
                <ul className="mt-2 divide-y divide-champagne/50 border-y border-champagne/50 text-left">
                  {events.filter((e) => e.id !== next?.id).slice(0, 3).map((e) => (
                    <li key={e.id}>
                      <Link href={`/events/${e.slug}`} className="group flex items-center justify-between gap-4 py-3">
                        <span>
                          <span className="block font-[family-name:var(--font-display)] text-xl text-navy group-hover:italic">{e.title}</span>
                          <span className="text-sm text-navy-soft">{formatShortDate(e.startsAt)}</span>
                        </span>
                        <ArrowIcon className="h-4 w-4 shrink-0 text-antique transition-transform group-hover:translate-x-1" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row lg:justify-start">
              {next ? (
                <Link href="/events" className="btn-quiet btn">View all events</Link>
              ) : (
                <Link href="/join" className="btn btn-primary">Join the Club</Link>
              )}
            </div>
          </div>
          <div className="reveal relative">
            {next ? (
              <Invitation event={next} tilt />
            ) : (
              <div className="frame-double mx-auto max-w-xl px-8 py-14 text-center">
                <Mountains variant="crest" className="mx-auto h-auto w-44" />
                <p className="script mt-2 text-[3rem] leading-none text-navy">Coming Soon</p>
                <p className="mt-4 font-[family-name:var(--font-display)] text-2xl uppercase tracking-[0.08em] text-navy">{brand.monthlyEvent}</p>
                <GoldRule className="mt-5" width="w-20" />
                <p className="mx-auto mt-5 max-w-sm text-navy-soft">Date, time and RSVP details will appear here as soon as they&rsquo;re set.</p>
              </div>
            )}
            <Tile face="green-dragon" className="tile-lift absolute -bottom-8 -left-2 hidden h-28 w-auto -rotate-12 lg:block" />
          </div>
        </div>
      </section>

      {/* =========================== OUR CLUB =========================== */}
      <section aria-labelledby="club-title" className="py-20 sm:py-28">
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 sm:px-8 md:grid-cols-2 lg:gap-24">
          <div className="reveal relative order-2 md:order-1">
            <ArchFrame photo={photos[0] ? { url: photos[0].url, alt: photos[0].alt } : undefined} />
          </div>
          <div className="order-1 md:order-2">
            <SectionHeading align="left" eyebrow="Our club" title={content.clubHeading} id="club-title" />
            <p className="reveal mt-7 font-[family-name:var(--font-display)] text-[1.7rem] italic leading-snug text-navy">{content.clubLead}</p>
            <p className="reveal mt-4 text-[1.05rem] leading-relaxed text-navy-soft">{content.clubBody}</p>
            <p className="reveal mt-8 -ml-3">
              <Swash className="script text-[1.7rem] leading-tight text-navy lg:text-[2.1rem]">{brand.lines.friendship}</Swash>
            </p>
            <Link href="/our-club" className="btn btn-secondary reveal mt-9">Discover Our Story</Link>
          </div>
        </div>
      </section>

      {/* ======================= WHAT TO EXPECT: the menu card ======================= */}
      <section aria-labelledby="menu-title" className="relative py-20 sm:py-28">
        <div className="mx-auto max-w-4xl px-5 sm:px-8">
          <div className="frame-double reveal relative px-6 py-14 sm:px-14 sm:py-16">
            <FloralSpray className="pointer-events-none absolute -left-6 -top-10 h-28 w-auto -scale-y-100 sm:-left-10 sm:h-36" mirror />
            <FloralSpray className="pointer-events-none absolute -bottom-8 -right-6 h-28 w-auto sm:-right-10 sm:h-36" />
            <SectionHeading eyebrow="What to expect" title={<>What&rsquo;s on the Table</>} id="menu-title"
              intro={<p>{brand.lines.stay}</p>} />
            <ul className="mx-auto mt-12 max-w-2xl">
              {OFFERINGS.map((o, i) => {
                const upcoming = nextByType(o.type);
                const confirmed = o.type === "monthly-social" || Boolean(upcoming);
                return (
                  <li key={o.type} className={`group grid grid-cols-[3.5rem_1fr] items-start gap-5 py-7 sm:grid-cols-[4.5rem_1fr] sm:gap-8 ${i > 0 ? "border-t border-champagne/50" : ""}`}>
                    <Tile face={o.face} className="tile-lift-group tile-lift h-auto w-full" />
                    <div>
                      <h3 className="text-[1.75rem] leading-tight sm:text-[2rem]">{o.title}</h3>
                      <p className="mt-2 font-[family-name:var(--font-display)] text-[1.2rem] italic leading-snug text-navy-soft">{o.text}</p>
                      <p className="mt-3 text-[0.8rem] font-semibold tracking-[0.18em] uppercase">
                        {upcoming ? (
                          <Link href={`/events/${upcoming.slug}`} className="inline-flex items-center gap-2 py-1 text-navy hover:text-antique">
                            Next: {formatShortDate(upcoming.startsAt)} <ArrowIcon className="h-3.5 w-3.5" />
                          </Link>
                        ) : confirmed ? (
                          <span className="text-sage-deep">Dates posted on the events page</span>
                        ) : (
                          <Link href="/join" className="inline-flex items-center gap-2 py-1 text-sage-deep hover:text-navy">
                            Interested? Tell us when you join <ArrowIcon className="h-3.5 w-3.5" />
                          </Link>
                        )}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </section>

      {/* ========================= NEW TO MAHJONG ========================= */}
      <section aria-labelledby="new-title" className="relative overflow-hidden py-20 sm:py-28">
        <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(50%_55%_at_74%_42%,rgb(228_236_243/0.95),transparent_72%)]" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:gap-20">
          <div>
            <SectionHeading align="left" eyebrow="New to Mahjong?" title="Everyone Starts With Their First Tile" id="new-title"
              intro={<p>Curious about Mahjong? We&rsquo;ll help you understand the tiles, learn the basics, and feel confident finding your place at the table.</p>} />
            <ol className="reveal mt-10 space-y-6">
              {[
                ["What Mahjong is", "A game of skill, strategy and a little luck, played with beautiful tiles, usually four friends to a table."],
                ["Your first gathering", "Come as you are. Look for “Beginner friendly” on an invitation, and let us know you're new when you RSVP."],
                ["Learn at your own pace", "Our Learn Mahjong page walks through the tiles and the basics, with answers to common questions."],
              ].map(([t, d], i) => (
                <li key={t} className="flex gap-5">
                  <span aria-hidden="true" className="nums mt-1 flex h-10 w-10 shrink-0 items-center justify-center border border-champagne font-[family-name:var(--font-display)] text-xl text-navy">{i + 1}</span>
                  <div>
                    <h3 className="font-sans text-[0.8rem] font-semibold tracking-[0.2em] uppercase">{t}</h3>
                    <p className="mt-1.5 text-navy-soft">{d}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="reveal mt-10 flex flex-col gap-3 sm:flex-row">
              <Link href="/learn" className="btn btn-primary">Learn Mahjong</Link>
              <Link href="/learn#faq" className="btn btn-quiet">Common questions</Link>
            </div>
          </div>
          <div className="reveal">
            <Tableau variant="hand" className="mx-auto h-auto w-full max-w-xl" label="A hand of Mahjong tiles fanned out among blue flowers: one dot, three bams, green dragon, three craks and a flower tile" />
            <div className="mx-auto mt-6 max-w-md">
              <details className="group border-y border-champagne/60 py-1">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 font-[family-name:var(--font-display)] text-xl text-navy">
                  {faqs[0].q}
                  <span aria-hidden="true" className="text-antique transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="pb-4 text-navy-soft">{faqs[0].a}</p>
              </details>
              <details className="group border-b border-champagne/60 py-1">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 font-[family-name:var(--font-display)] text-xl text-navy">
                  {faqs[1].q}
                  <span aria-hidden="true" className="text-antique transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="pb-4 text-navy-soft">{faqs[1].a}</p>
              </details>
            </div>
          </div>
        </div>
      </section>

      {/* ============================ GALLERY ============================ */}
      <section aria-labelledby="gallery-title" className="py-20 sm:py-28">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <SectionHeading eyebrow="Gallery" title="Around the Table" id="gallery-title" intro={<p>{brand.lines.together}</p>} />
          <div className="reveal mt-12">
            {photos.length > 0 ? (
              <GalleryGrid items={photos} limit={6} />
            ) : (
              <GalleryPlaceholder />
            )}
          </div>
          <div className="mt-10 text-center">
            <Link href="/gallery" className="btn btn-quiet">See the full gallery</Link>
          </div>
        </div>
      </section>

      {/* ============================ JOIN ============================ */}
      <section aria-labelledby="join-title" className="relative border-t border-champagne/40 bg-mist/60 py-20 sm:py-28">
        <div className="relative mx-auto max-w-5xl px-4 sm:px-8">
          <div className="bg-paper p-[8px] shadow-[0_30px_60px_-45px_rgb(5_38_67/0.4)] ring-1 ring-champagne sm:p-[10px]">
            <div className="grid border border-champagne/60 md:grid-cols-[0.85fr_1.15fr]">
              <div className="relative flex flex-col items-center overflow-hidden bg-cream px-6 pb-12 pt-10 text-center sm:px-10 md:border-r md:border-champagne/60 md:pt-14">
                <Mountains variant="crest" className="h-auto w-52" />
                <p className="script -mt-1 text-[2.8rem] leading-none text-navy">Join us</p>
                <h2 id="join-title" className="mt-3 text-[2.3rem] leading-[1.1] sm:text-[2.7rem]">There&rsquo;s a Seat for You</h2>
                <GoldRule className="mt-5" width="w-14" />
                <p className="mt-6 max-w-xs text-navy-soft">Be the first to hear about upcoming socials, special gatherings, and opportunities to play.</p>
                <ul className="mt-8 w-full max-w-[17rem] space-y-3 border-y border-champagne/50 py-5 text-left text-[0.95rem] text-navy">
                  {["Hear first when RSVPs open", "Choose email, text, or both", "Never played? You're welcome too", "Ask to be removed any time"].map((t) => (
                    <li key={t} className="flex items-start gap-3">
                      <Heart className="mt-[0.45rem] h-2.5 w-2.5 shrink-0" />
                      {t}
                    </li>
                  ))}
                </ul>
                <Tableau variant="trio" className="mt-10 hidden h-auto w-full max-w-[16rem] md:block" />
              </div>
              <div className="bg-paper px-5 py-10 sm:px-10 sm:py-12">
                <JoinForm compact />
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

/** Arched photograph frame (the organizer's photo, or an illustration until one is uploaded). */
function ArchFrame({ photo }: { photo?: { url: string; alt: string } }) {
  return (
    <figure className="relative mx-auto max-w-md">
      <div className="relative aspect-[4/5] overflow-hidden rounded-t-[999px] border border-champagne bg-mist p-2">
        <div className="relative h-full w-full overflow-hidden rounded-t-[999px] border border-champagne/60 bg-cream">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo.url} alt={photo.alt} className="h-full w-full object-cover" loading="lazy" />
          ) : (
            <div className="relative h-full bg-linear-to-b from-mist via-cream to-cream">
              {/* a window onto Traverse Mountain, tiles on the table in front */}
              <Heart className="absolute left-1/2 top-[13%] h-3 w-3 -translate-x-1/2 opacity-70" />
              <Mountains variant="panorama" className="absolute inset-x-[-30%] top-[22%] h-auto w-[160%] max-w-none" sizes="(max-width: 768px) 140vw, 720px" />
              <div className="absolute inset-x-0 bottom-0 h-[42%] bg-linear-to-t from-cream via-cream/90 to-transparent" />
              <Tableau variant="scatter" className="absolute inset-x-[4%] bottom-[3%] h-auto w-[92%]" label="Illustration of Mahjong tiles and blue flowers on a table beneath the mountains" />
            </div>
          )}
        </div>
      </div>
      <FloralSpray className="pointer-events-none absolute -bottom-10 -right-10 h-32 w-auto" />
      <FloralSpray className="pointer-events-none absolute -bottom-10 -left-10 h-28 w-auto" mirror />
    </figure>
  );
}
