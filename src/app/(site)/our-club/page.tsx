import type { Metadata } from "next";
import Link from "next/link";
import { FloralSpray } from "@/components/brand/Botanicals";
import { Emblem } from "@/components/brand/Logo";
import { GoldRule, Mountains } from "@/components/brand/Ornaments";
import { Tile, type TileFace } from "@/components/brand/Tile";
import { PageHeader } from "@/components/ui/PageHeader";
import { brand } from "@/content/site";
import { getSiteContent, paragraphs } from "@/lib/content";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Our Club",
  description: "Mahjletov is a Mahjong club for neighbors in Traverse Mountain, Lehi, Utah, built around friendship, good conversation and beautiful tiles.",
  alternates: { canonical: "/our-club" },
};

const PILLARS: { word: string; face: TileFace; text: string }[] = [
  { word: "Good Fortune", face: "green-dragon", text: "發 (fā) is the Green Dragon tile. Its character means “to prosper”, and it's the centerpiece of our emblem. We like to think a little good fortune finds everyone at the table, whether or not the tiles cooperate." },
  { word: "Great Friends", face: "flower", text: "The heart of every gathering is the company. New faces become familiar ones, and familiar ones become friends. It's the part of the game no one ever loses." },
  { word: "Beautiful Tiles", face: "five-dot", text: "There's real joy in the click of the tiles, the patterns of the suits and a table set with care. We love the craft and the tradition of the game as much as the play." },
];

export default async function OurClubPage() {
  const c = await getSiteContent();
  const story = paragraphs(c.storyBody);

  return (
    <>
      <PageHeader eyebrow="Our club" script={brand.lines.together} title={c.clubHeading} />

      <section className="mx-auto grid max-w-6xl items-center gap-14 px-5 sm:px-8 md:grid-cols-[0.9fr_1.1fr] lg:gap-20">
        <div className="reveal relative mx-auto w-full max-w-sm">
          <Emblem id="club-emblem" className="h-auto w-full drop-shadow-[0_20px_30px_rgb(5_38_67/0.12)]" />
          <FloralSpray className="pointer-events-none absolute -bottom-6 -left-10 h-28 w-auto" mirror />
        </div>
        <div className="reveal">
          <p className="font-[family-name:var(--font-display)] text-[2rem] italic leading-snug text-navy">{c.clubLead}</p>
          <p className="mt-5 text-[1.08rem] leading-relaxed text-navy-soft">{c.clubBody}</p>
          {c.hostName && <p className="script mt-6 text-[2.2rem] text-mountain">{c.hostName}</p>}
        </div>
      </section>

      {story.length > 0 && (
        <section aria-labelledby="story-title" className="mx-auto mt-24 max-w-3xl px-5 sm:px-8">
          <div className="frame-double px-6 py-12 sm:px-14">
            <h2 id="story-title" className="text-center text-[2.4rem]">Our Story</h2>
            <GoldRule className="mt-4" width="w-16" />
            <div className="prose-club mt-8 text-[1.08rem] leading-relaxed text-ink/90">
              {story.map((p, i) => <p key={i}>{p}</p>)}
            </div>
          </div>
        </section>
      )}

      <section aria-labelledby="pillars-title" className="mx-auto mt-28 max-w-5xl px-5 sm:px-8">
        <div data-reveal className="text-center">
          <p className="eyebrow text-antique">What we&rsquo;re about</p>
          <h2 id="pillars-title" className="mt-3 text-[2.6rem] sm:text-[3.2rem]">{brand.tagline}</h2>
          <GoldRule className="mt-5" width="w-20" />
        </div>
        <ol className="mt-16 space-y-16 sm:space-y-20">
          {PILLARS.map((p, i) => (
            <li key={p.word} className={`reveal group flex flex-col items-center gap-8 text-center sm:flex-row sm:text-left ${i % 2 ? "sm:flex-row-reverse sm:text-right" : ""}`}>
              <Tile face={p.face} className="tile-lift-group tile-lift h-36 w-auto shrink-0 sm:h-44" />
              <div className="max-w-xl">
                <p className="nums text-[0.72rem] font-semibold tracking-[0.3em] text-antique uppercase">No. {i + 1}</p>
                <h3 className="mt-2 text-[2.2rem] sm:text-[2.6rem]">{p.word}</h3>
                <p className="mt-3 text-[1.05rem] leading-relaxed text-navy-soft">{p.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="where-title" className="relative mt-28 overflow-hidden px-5 py-20 text-center sm:px-8">
        <div aria-hidden="true" className="absolute inset-0 bg-mist/70" />
        <div className="relative mx-auto max-w-2xl">
          <Mountains variant="crest" className="mx-auto h-auto w-56" />
          <h2 id="where-title" className="mt-3 text-[2.4rem] sm:text-[2.8rem]">Rooted in Traverse Mountain</h2>
          <GoldRule className="mt-4" width="w-16" />
          <p className="lede mt-6">
            We&rsquo;re neighbors in Traverse Mountain, Lehi, gathering beneath the same peaks that frame our logo. When a gathering is held at a private home, the address is shared only with confirmed guests, never on this website.
          </p>
          <p className="script mt-8 text-[2.4rem] text-navy">{brand.lines.tradition}</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/join" className="btn btn-primary">Join the Club</Link>
            <Link href="/events" className="btn btn-secondary">View Upcoming Events</Link>
          </div>
        </div>
      </section>
    </>
  );
}
