import type { Metadata } from "next";
import Link from "next/link";
import { GoldRule } from "@/components/brand/Ornaments";
import { Tableau } from "@/components/brand/Tableau";
import { Tile, type TileFace } from "@/components/brand/Tile";
import { PageHeader } from "@/components/ui/PageHeader";
import { faqs } from "@/content/site";
import { getSiteContent } from "@/lib/content";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Learn Mahjong",
  description: "New to Mahjong? A friendly introduction to the tiles, how a game flows and what to expect at your first Mahjletov gathering in Lehi, Utah.",
  alternates: { canonical: "/learn" },
};

const FAMILIES: { name: string; faces: TileFace[]; text: string }[] = [
  { name: "Dots", faces: ["one-dot", "five-dot"], text: "Also called circles. One of the three suits, numbered one to nine. Count the circles to know the number." },
  { name: "Bams", faces: ["three-bam"], text: "Short for bamboo: the second suit, also one to nine. In many sets, the One Bam is drawn as a bird." },
  { name: "Craks", faces: ["three-crak"], text: "Short for characters: the third suit. The top character is the number; the bottom, 萬, means ten thousand." },
  { name: "Winds", faces: ["east", "south"], text: "East, South, West and North (東 南 西 北). Honor tiles with no numbers." },
  { name: "Dragons", faces: ["red-dragon", "green-dragon", "white-dragon"], text: "Red (中), Green (發) and White, which is usually blank or a simple frame. Traditionally colored red and green; ours are drawn in our club navy." },
  { name: "Flowers", faces: ["flower"], text: "Decorative bonus tiles. How they're used depends on the style being played." },
];

export default async function LearnPage() {
  const c = await getSiteContent();
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd).replace(/</g, "\\u003c") }} />
      <PageHeader
        eyebrow="Learn Mahjong"
        script="New to the table?"
        title="Everyone Starts With Their First Tile"
        intro={<p>Curious about Mahjong? Here&rsquo;s a gentle introduction to the tiles and the flow of the game, and what to expect when you join us for the first time.</p>}
      />

      {/* What it is */}
      <section aria-labelledby="what-title" className="mx-auto grid max-w-6xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-2 lg:gap-20">
        <div className="reveal prose-club">
          <h2 id="what-title" className="text-[2.4rem] sm:text-[2.8rem]">What Is Mahjong?</h2>
          <GoldRule className="mt-4" align="start" />
          <p className="mt-6 text-[1.06rem] leading-relaxed text-navy-soft">
            Mahjong is a tile game that began in China in the 1800s and arrived in America in the 1920s, where it has been a beloved social tradition ever since. It&rsquo;s usually played by four people around a square table.
          </p>
          <p className="text-[1.06rem] leading-relaxed text-navy-soft">
            Think of it a little like a card game such as rummy, played with beautiful tiles: you draw and discard, building your hand into sets until you complete a winning hand and call out <em>&ldquo;Mahjong!&rdquo;</em>
          </p>
          <p className="text-[1.06rem] leading-relaxed text-navy-soft">
            There are several styles. American Mahjong uses a set of 152 tiles, including jokers, and a card of winning hands published each year by the National Mah Jongg League. Chinese and Hong Kong styles use 144 tiles and no jokers.
          </p>
          {c.mahjongStyle && (
            <div className="mt-6 border-l-2 border-antique bg-paper px-5 py-4">
              <p className="field-label !mb-1">At Mahjletov</p>
              <p className="text-ink">{c.mahjongStyle}</p>
            </div>
          )}
        </div>
        <div className="reveal">
          <Tableau variant="scatter" className="mx-auto h-auto w-full max-w-lg" label="Mahjong tiles scattered among blue flowers: red dragon, five dots, white dragon, three bams and a flower tile" />
        </div>
      </section>

      {/* Meet the tiles */}
      <section aria-labelledby="tiles-title" className="relative mt-28 py-20">
        <div aria-hidden="true" className="absolute inset-0 bg-mist/60" />
        <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
          <div data-reveal className="text-center">
            <p className="eyebrow text-antique">Meet the tiles</p>
            <h2 id="tiles-title" className="mt-3 text-[2.6rem] sm:text-[3.2rem]">A Field Guide to the Set</h2>
            <GoldRule className="mt-5" width="w-20" />
            <p className="lede mx-auto mt-6 max-w-2xl">Most sets have three numbered suits, plus honor tiles and flowers. There are four of each suit and honor tile, so you&rsquo;ll see plenty of each.</p>
          </div>
          <ul className="mt-14 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {FAMILIES.map((f) => (
              <li key={f.name} className="reveal group">
                <div className="flex h-36 items-end gap-3">
                  {f.faces.map((face) => (
                    <Tile key={face} face={face} decorative={false} className="tile-lift-group tile-lift h-32 w-auto" />
                  ))}
                </div>
                <h3 className="mt-5 text-[1.9rem]">{f.name}</h3>
                <div className="mt-2 h-px w-12 bg-champagne" aria-hidden="true" />
                <p className="mt-3 text-navy-soft">{f.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* How a game flows */}
      <section aria-labelledby="flow-title" className="mx-auto mt-28 max-w-4xl px-5 sm:px-8">
        <div data-reveal className="text-center">
          <p className="eyebrow text-antique">The basics</p>
          <h2 id="flow-title" className="mt-3 text-[2.6rem] sm:text-[3.2rem]">How a Game Flows</h2>
          <GoldRule className="mt-5" width="w-20" />
        </div>
        <ol className="mt-12 space-y-0">
          {[
            ["Build the wall", "The tiles are shuffled face down (“the washing”) and stacked into four walls, forming a square in the middle of the table."],
            ["Deal the hands", "Each player takes a starting hand of tiles from the wall, with the dealer taking one extra. In American Mahjong, players then pass tiles to one another in a ritual called the Charleston."],
            ["Draw and discard", "Taking turns, each player draws a tile and discards one, slowly shaping their hand. You can sometimes claim another player's discard to complete a set."],
            ["Build your sets", "Hands are made of groups such as three or four of a kind (a “pung” or “kong”). In American Mahjong, your hand must match one of the hands on that year's card."],
            ["Call “Mahjong!”", "The first player to complete a winning hand reveals it and calls Mahjong. Then the tiles are washed and the next game begins."],
          ].map(([t, d], i) => (
            <li key={t} className="reveal grid grid-cols-[3.5rem_1fr] gap-5 border-t border-champagne/60 py-7 last:border-b sm:grid-cols-[5rem_1fr] sm:gap-8">
              <span aria-hidden="true" className="nums font-[family-name:var(--font-display)] text-[3rem] leading-none text-mountain">{i + 1}</span>
              <div>
                <h3 className="text-[1.7rem]">{t}</h3>
                <p className="mt-2 text-navy-soft">{d}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-6 text-center text-sm text-navy-soft">Don&rsquo;t worry about memorizing any of this. It all makes sense once the tiles are in front of you.</p>
      </section>

      {/* First gathering */}
      <section aria-labelledby="first-title" className="mx-auto mt-28 max-w-5xl px-5 sm:px-8">
        <div className="frame-double grid gap-10 px-6 py-12 sm:px-12 md:grid-cols-[1fr_1fr]">
          <div>
            <p className="eyebrow text-antique">Your first gathering</p>
            <h2 id="first-title" className="mt-3 text-[2.3rem]">What to Expect</h2>
            <GoldRule className="mt-4" align="start" />
            <ul className="prose-club mt-6 text-navy-soft">
              <li>Look for gatherings marked <strong className="text-navy">Beginner friendly</strong> or <strong className="text-navy">All levels welcome</strong>.</li>
              <li>RSVP online. Mention in your note that you&rsquo;re new.</li>
              <li>Your confirmation includes the address and anything to bring.</li>
              <li>Come as you are. Everyone at the table started somewhere.</li>
            </ul>
          </div>
          <div>
            <p className="eyebrow text-antique">Beginner resources</p>
            <h2 className="mt-3 text-[2.3rem]">Keep Learning</h2>
            <GoldRule className="mt-4" align="start" />
            <ul className="prose-club mt-6 text-navy-soft">
              <li>
                <a href="https://www.nationalmahjonggleague.org/" target="_blank" rel="noopener noreferrer">National Mah Jongg League</a>: publishers of the annual card used in American Mahjong.<span className="sr-only"> (opens in a new tab)</span>
              </li>
              <li><Link href="/scorecard">Printable Mahjletov scorecard</Link> for keeping track at home.</li>
              <li><Link href="/events">Upcoming gatherings</Link>, the best way to learn, with friends.</li>
            </ul>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" aria-labelledby="faq-title" className="mx-auto mt-28 max-w-3xl scroll-mt-28 px-5 sm:px-8">
        <div data-reveal className="text-center">
          <p className="eyebrow text-antique">Questions</p>
          <h2 id="faq-title" className="mt-3 text-[2.6rem] sm:text-[3.2rem]">Frequently Asked</h2>
          <GoldRule className="mt-5" width="w-20" />
        </div>
        <div className="mt-10 border-t border-champagne/60">
          {faqs.map((f) => (
            <details key={f.q} className="group border-b border-champagne/60">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 py-4 font-[family-name:var(--font-display)] text-[1.45rem] leading-snug text-navy">
                {f.q}
                <span aria-hidden="true" className="text-2xl text-antique transition-transform duration-300 group-open:rotate-45">+</span>
              </summary>
              <p className="pb-6 text-navy-soft">{f.a}</p>
            </details>
          ))}
        </div>
        <div className="mt-14 text-center">
          <p className="script text-[2.4rem] text-mountain">There&rsquo;s a seat for you at our table.</p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/events" className="btn btn-primary">Find a Beginner Gathering</Link>
            <Link href="/contact" className="btn btn-secondary">Ask a Question</Link>
          </div>
        </div>
      </section>
    </>
  );
}
