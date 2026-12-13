"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Heart, Mountains, Swash } from "@/components/brand/Ornaments";
import { NAV } from "@/content/nav";


export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the menu on navigation.
  useEffect(() => setOpen(false), [pathname]);

  // Lock scroll, close on Escape, and keep focus inside the open menu.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const first = panelRef.current?.querySelector<HTMLElement>("a, button");
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
      if (e.key === "Tab" && panelRef.current) {
        const items = [toggleRef.current, ...panelRef.current.querySelectorAll<HTMLElement>("a, button")].filter(Boolean) as HTMLElement[];
        const i = items.indexOf(document.activeElement as HTMLElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); items[items.length - 1].focus(); }
        else if (!e.shiftKey && i === items.length - 1) { e.preventDefault(); items[0].focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header className={`no-print sticky top-0 z-50 transition-[background-color,box-shadow] duration-500 ${scrolled || open ? "bg-cream/95 shadow-[0_10px_30px_-24px_rgb(5_38_67/0.45)]" : "bg-ivory/0"}`}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-[70] focus:bg-navy focus:px-4 focus:py-2 focus:text-cream">
        Skip to content
      </a>
      <div className={`mx-auto flex max-w-7xl items-center justify-between gap-6 px-5 transition-[height] duration-500 sm:px-8 ${scrolled ? "h-16" : "h-20 lg:h-24"}`}>
        <Link href="/" className="group flex flex-col leading-none" aria-label="Mahjletov home">
          <span className="script text-[2.1rem] text-navy transition-colors group-hover:text-ink sm:text-[2.4rem]">Mahjletov</span>
          <span className="mt-0.5 whitespace-nowrap text-[0.55rem] font-medium tracking-[0.32em] text-navy-soft uppercase">Traverse Mountain</span>
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-5 xl:gap-9">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  aria-current={isActive(n.href) ? "page" : undefined}
                  className="group relative whitespace-nowrap py-2 text-[0.68rem] font-medium tracking-[0.16em] text-navy uppercase xl:text-[0.72rem] xl:tracking-[0.2em]"
                >
                  {n.label}
                  <span className={`absolute inset-x-0 -bottom-0.5 h-px origin-center bg-antique transition-transform duration-500 ${isActive(n.href) ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"}`} />
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-3">
          <Link href="/join" className="btn btn-primary hidden !min-h-11 !px-5 !text-[0.7rem] sm:inline-flex">
            Join the Club
          </Link>
          <button
            ref={toggleRef}
            type="button"
            className="relative z-[55] -mr-2 flex h-12 w-12 items-center justify-center lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((o) => !o)}
          >
            <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
            <span aria-hidden="true" className="relative block h-4 w-7">
              <span className={`absolute left-0 block h-px w-7 bg-navy transition-transform duration-500 ${open ? "top-2 rotate-45" : "top-0"}`} />
              <span className={`absolute left-1.5 top-2 block h-px w-5.5 bg-antique transition-opacity duration-300 ${open ? "opacity-0" : "opacity-100"}`} />
              <span className={`absolute left-0 block h-px w-7 bg-navy transition-transform duration-500 ${open ? "top-2 -rotate-45" : "top-4"}`} />
            </span>
          </button>
        </div>
      </div>
      {/* the gold hairline under the bar */}
      <div aria-hidden="true" className={`h-px bg-linear-to-r from-champagne/0 via-champagne to-champagne/0 transition-opacity duration-500 ${scrolled ? "opacity-100" : "opacity-60"}`} />

      {/* Mobile menu: an ivory card that unfolds from the top */}
      <div
        id="mobile-menu"
        ref={panelRef}
        hidden={!open}
        className="fixed inset-0 top-0 z-50 overflow-y-auto bg-cream lg:hidden"
        style={{ animation: open ? "rise-in 0.5s var(--ease-gentle) both" : undefined }}
      >
        <div className="flex min-h-full flex-col px-6 pb-10 pt-24">
          <div className="frame-double flex flex-1 flex-col items-center px-6 py-10 text-center">
            <Mountains variant="crest" className="mx-auto -mt-2 mb-1 h-auto w-40" sizes="160px" />
            <p className="eyebrow mb-8 text-[0.65rem]">Traverse Mountain Mahjong Club</p>
            <nav aria-label="Mobile">
              <ul className="space-y-1">
                {NAV.map((n, i) => (
                  <li key={n.href} style={{ animation: `rise-in 0.6s var(--ease-gentle) ${0.08 * i + 0.1}s both` }}>
                    <Link
                      href={n.href}
                      aria-current={isActive(n.href) ? "page" : undefined}
                      className="block py-2 font-[family-name:var(--font-display)] text-[1.9rem] leading-tight text-navy aria-[current=page]:italic"
                    >
                      {n.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="my-8 flex items-center gap-3" aria-hidden="true">
              <span className="h-px w-12 bg-champagne" />
              <Heart className="h-3 w-3" />
              <span className="h-px w-12 bg-champagne" />
            </div>
            <Link href="/join" className="btn btn-primary w-full max-w-xs">Join the Club</Link>
            <p className="mt-auto pt-10"><Swash className="script text-[1.8rem] text-navy">There&rsquo;s a seat for you</Swash></p>
          </div>
        </div>
      </div>
    </header>
  );
}
