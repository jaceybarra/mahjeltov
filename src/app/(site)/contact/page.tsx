import type { Metadata } from "next";
import { Flower } from "@/components/brand/Botanicals";
import { GoldRule } from "@/components/brand/Ornaments";
import { ContactForm } from "@/components/forms/ContactForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { brand } from "@/content/site";
import { getSiteContent } from "@/lib/content";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Contact",
  description: "Questions about Mahjletov, the Traverse Mountain Mahjong Club in Lehi, Utah? Send us a note.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const c = await getSiteContent();
  const social = [c.instagramUrl && { href: c.instagramUrl, label: "Instagram" }, c.facebookUrl && { href: c.facebookUrl, label: "Facebook" }].filter(Boolean) as { href: string; label: string }[];
  return (
    <>
      <PageHeader eyebrow="Contact" script="Say hello" title="We'd Love to Hear From You" intro={<p>Questions about joining, a first-time nerves note, or an idea for a gathering: send it our way.</p>} />
      <div className="mx-auto grid max-w-5xl gap-10 px-5 sm:px-8 md:grid-cols-[0.8fr_1.2fr]">
        <aside className="reveal text-center md:text-left">
          <Flower className="mx-auto h-14 w-14 md:mx-0" />
          <h2 className="mt-4 text-[2rem]">{brand.fullName}</h2>
          <GoldRule className="mt-3 md:hidden" width="w-12" heart={false} /><GoldRule className="mt-3 hidden md:flex" align="start" />
          <p className="mt-4 text-navy-soft">{brand.location}</p>
          {c.contactEmail && (
            <p className="mt-4">
              <a href={`mailto:${c.contactEmail}`} className="text-navy underline decoration-champagne underline-offset-4">{c.contactEmail}</a>
            </p>
          )}
          {social.length > 0 && (
            <ul className="mt-4 flex justify-center gap-5 md:justify-start">
              {social.map((s) => (
                <li key={s.label}>
                  <a href={s.href} target="_blank" rel="noopener noreferrer" className="eyebrow inline-block py-2 hover:text-antique">{s.label}<span className="sr-only"> (opens in a new tab)</span></a>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-8 text-sm text-navy-soft">For RSVP changes, use the personal link in your confirmation. It&rsquo;s the quickest way.</p>
        </aside>
        <div className="frame-double reveal px-6 py-9 sm:px-10">
          <ContactForm />
        </div>
      </div>
    </>
  );
}
