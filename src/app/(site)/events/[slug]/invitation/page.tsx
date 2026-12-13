import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CornerFloral } from "@/components/brand/Botanicals";
import { CalendarIcon, ClockIcon, PinIcon } from "@/components/brand/Icons";
import { Heart, Mountains } from "@/components/brand/Ornaments";
import { PrintButton } from "@/components/ui/PrintButton";
import { brand } from "@/content/site";
import { config } from "@/lib/config";
import { getPublicEventBySlug } from "@/lib/data/store";
import { formatDate, formatTimeRange } from "@/lib/time";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Printable Invitation", robots: { index: false } };

/** A 5x7 invitation in the style of the branding board, ready to print. */
export default async function PrintableInvitation({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const e = await getPublicEventBySlug(slug);
  if (!e) notFound();
  const url = `${config.siteUrl.replace(/^https?:\/\//, "")}/events/${e.slug}`;
  return (
    <div className="mx-auto max-w-3xl px-5 py-10 print:p-0">
      <div className="no-print mb-8 text-center">
        <p className="text-navy-soft">A 5 × 7 inch invitation. Print it on card stock, or save it as a PDF to share.</p>
        <div className="mt-4"><PrintButton label="Print invitation" /></div>
      </div>
      <article className="relative mx-auto w-full max-w-[5in] bg-paper sm:aspect-[5/7] print:aspect-[5/7] p-[7px] ring-1 ring-navy/70 print:shadow-none">
        <div className="relative flex h-full flex-col items-center border border-navy/50 px-5 pb-6 pt-6 text-center sm:px-9">
          <CornerFloral className="absolute bottom-1 left-1 h-14 w-14 -rotate-90 sm:h-20 sm:w-20" />
          <CornerFloral className="absolute bottom-1 right-1 h-14 w-14 rotate-180 sm:h-20 sm:w-20" />
          <Mountains variant="crest" priority className="h-auto w-44" />
          <p className="-mt-1 text-[2.9rem] font-bold leading-none tracking-[0.02em] text-navy" style={{ fontFamily: "var(--font-display)" }}>MAHJLETOV</p>
          <p className="mt-2 text-[0.62rem] font-semibold leading-relaxed tracking-[0.3em] text-navy uppercase">Traverse Mountain<br />Mahjong Club</p>
          <p className="script mt-3 text-[3rem] leading-none text-navy">You&rsquo;re Invited!</p>
          <p className="mt-3 max-w-[17rem] font-[family-name:var(--font-display)] text-[1.15rem] leading-snug text-ink">
            Good friends, great tiles and a little friendly competition. Join us for {e.title}!
          </p>
          <dl className="mt-6 w-full space-y-3 sm:mt-auto sm:pt-4 text-left text-[0.88rem] text-ink">
            {[
              { icon: <CalendarIcon className="h-4 w-4 shrink-0 text-navy" />, k: "Date", v: formatDate(e.startsAt) },
              { icon: <PinIcon className="h-4 w-4 shrink-0 text-navy" />, k: "Location", v: e.publicLocation ? `${e.publicLocation} · address with your RSVP` : "Address sent with your RSVP" },
              { icon: <ClockIcon className="h-4 w-4 shrink-0 text-navy" />, k: "Time", v: formatTimeRange(e.startsAt, e.endsAt) },
            ].map((d) => (
              <div key={d.k} className="flex items-end gap-2.5 border-b border-navy/30 pb-1">
                {d.icon}
                <dt className="font-[family-name:var(--font-display)] text-[1.05rem] text-navy">{d.k}:</dt>
                <dd className="flex-1 text-right">{d.v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 break-all text-[0.7rem] tracking-wide text-navy-soft">RSVP at {url}</p>
          <div className="mt-4 flex w-full items-center justify-center gap-3">
            <span className="h-px flex-1 bg-champagne" />
            <p className="script text-[1.6rem] leading-none text-navy">Mahjong · Friends · Fun</p>
            <span className="h-px flex-1 bg-champagne" />
          </div>
          <Heart className="mt-2 h-3 w-3" />
        </div>
      </article>
    </div>
  );
}
