import type { Metadata } from "next";
import { Tableau } from "@/components/brand/Tableau";
import { JoinForm } from "@/components/forms/JoinForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { brand } from "@/content/site";
import { getSiteContent } from "@/lib/content";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Join the Club",
  description: "Join Mahjletov, the Traverse Mountain Mahjong Club, and be the first to hear about socials, beginner gatherings and opportunities to play in Lehi, Utah.",
  alternates: { canonical: "/join" },
};

export default async function JoinPage() {
  const c = await getSiteContent();
  return (
    <>
      <PageHeader eyebrow="Join the club" script="Pull up a chair" title="There's a Seat for You" intro={<p>Be the first to hear about upcoming socials, special gatherings, and opportunities to play. All experience levels are welcome, including none at all.</p>} />
      <div className="mx-auto grid max-w-6xl gap-12 px-5 sm:px-8 lg:grid-cols-[1.25fr_0.75fr] lg:gap-16">
        <div className="frame-double px-6 py-9 sm:px-10 sm:py-12">
          <JoinForm />
        </div>
        <aside className="lg:pt-6">
          <Tableau variant="trio" className="mx-auto h-auto w-full max-w-sm" />
          <h2 className="mt-8 text-center text-[1.9rem] lg:text-left">What happens next</h2>
          <ol className="mt-5 space-y-5">
            {[
              ["You're on the list", "We'll keep your details private and use them only for club news."],
              ["Hear about gatherings", "When new socials and gatherings are posted, you'll hear about them the way you prefer."],
              ["RSVP and come play", "Save your seat online in under a minute. We'll take it from there."],
            ].map(([t, d], i) => (
              <li key={t} className="flex gap-4">
                <span aria-hidden="true" className="nums flex h-9 w-9 shrink-0 items-center justify-center border border-champagne font-[family-name:var(--font-display)] text-lg text-navy">{i + 1}</span>
                <div><h3 className="font-sans text-[0.78rem] font-semibold tracking-[0.18em] uppercase">{t}</h3><p className="mt-1 text-navy-soft">{d}</p></div>
              </li>
            ))}
          </ol>
          {c.joinNote && <p className="mt-8 border-l-2 border-antique pl-4 italic text-navy-soft">{c.joinNote}</p>}
          <p className="script mt-10 text-center text-[2.2rem] text-mountain lg:text-left">{brand.lines.friendship}</p>
        </aside>
      </div>
    </>
  );
}
