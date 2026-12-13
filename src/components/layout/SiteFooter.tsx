import Link from "next/link";
import { Emblem } from "@/components/brand/Logo";
import { Heart, Mountains } from "@/components/brand/Ornaments";
import { brand } from "@/content/site";
import { getSiteContent } from "@/lib/content";
import { NAV } from "@/content/nav";

export async function SiteFooter() {
  const c = await getSiteContent();
  const year = new Intl.DateTimeFormat("en-US", { year: "numeric", timeZone: "America/Denver" }).format(new Date());
  const social = [
    c.instagramUrl && { href: c.instagramUrl, label: "Instagram" },
    c.facebookUrl && { href: c.facebookUrl, label: "Facebook" },
  ].filter(Boolean) as { href: string; label: string }[];

  return (
    <footer className="no-print relative mt-16 overflow-hidden">
      <div className="relative -mb-px">
        <Mountains variant="panorama" className="fade-x mx-auto h-[11rem] w-full max-w-none object-cover object-top opacity-80 sm:h-[15rem] lg:h-[18rem]" sizes="100vw" />
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-b from-ivory/0 to-ivory" />
      </div>
      <div className="relative mx-auto max-w-6xl px-6 pb-10 sm:px-8">
        <div className="grid gap-12 border-t border-champagne/60 pt-12 md:grid-cols-[auto_1fr_1fr] md:gap-16">
          <div className="flex justify-center md:block">
            <Emblem id="footer-emblem" className="h-44 w-44" />
          </div>
          <nav aria-label="Footer">
            <p className="eyebrow mb-4 text-antique">Visit</p>
            <ul className="grid grid-cols-2 gap-x-6 gap-y-1">
              {[...NAV, { href: "/join", label: "Join the Club" }, { href: "/scorecard", label: "Printable Scorecard" }].map((n) => (
                <li key={n.href}>
                  <Link href={n.href} className="inline-block py-1.5 text-[0.95rem] text-navy decoration-champagne underline-offset-4 hover:underline">
                    {n.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <p className="eyebrow mb-4 text-antique">Say hello</p>
            <p className="text-[0.95rem] leading-relaxed text-navy-soft">
              {brand.fullName}
              <br />
              {brand.location}
            </p>
            <p className="mt-3 text-[0.95rem]">
              {c.contactEmail ? (
                <a href={`mailto:${c.contactEmail}`} className="text-navy underline decoration-champagne underline-offset-4 hover:decoration-navy">
                  {c.contactEmail}
                </a>
              ) : (
                <Link href="/contact" className="text-navy underline decoration-champagne underline-offset-4 hover:decoration-navy">
                  Send us a note
                </Link>
              )}
            </p>
            {social.length > 0 && (
              <ul className="mt-4 flex gap-5">
                {social.map((s) => (
                  <li key={s.label}>
                    <a href={s.href} rel="noopener noreferrer" target="_blank" className="eyebrow inline-block py-1.5 text-[0.68rem] hover:text-antique">
                      {s.label}
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* the board's motto banner: crest at left, motto in tracked capitals */}
        <div className="mx-auto mt-16 max-w-3xl bg-paper p-[6px] ring-1 ring-champagne/80">
          <div className="flex flex-col items-center gap-3 border border-champagne/50 px-6 py-7 text-center sm:flex-row sm:gap-8 sm:px-10 sm:text-left">
            <Mountains variant="crest" className="h-auto w-44 shrink-0 sm:w-56" />
            <div className="flex-1 sm:text-center">
              <p className="font-sans text-[0.95rem] font-medium leading-[1.9] tracking-[0.28em] text-navy uppercase sm:text-[1.05rem]">
                May the tiles be ever
                <br />
                in your favor!
              </p>
              <div className="mt-2 flex items-center justify-center gap-3" aria-hidden="true">
                <span className="h-px w-14 bg-champagne sm:w-20" />
                <Heart className="h-3 w-3" />
                <span className="h-px w-14 bg-champagne sm:w-20" />
              </div>
            </div>
          </div>
        </div>
        <p className="mt-8 text-center text-xs tracking-wide text-navy-soft">
          © {year} {brand.name} · {brand.fullName} ·{" "}
          <Link href="/privacy" className="underline decoration-champagne underline-offset-4 hover:decoration-navy">
            Privacy
          </Link>
        </p>
      </div>
    </footer>
  );
}
