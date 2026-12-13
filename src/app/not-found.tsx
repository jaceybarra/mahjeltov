import type { Metadata } from "next";
import Link from "next/link";
import { TileArt } from "@/components/brand/Tile";
import { GoldRule, Swash } from "@/components/brand/Ornaments";
import { SiteChrome } from "@/components/layout/SiteChrome";

export const metadata: Metadata = { title: "Page Not Found", robots: { index: false } };

/** A tile has wandered off the table. Blank White Dragon, face up, a little askew. */
export default function NotFound() {
  return (
    <SiteChrome>
      <section className="relative px-5 pb-16 pt-14 text-center sm:pt-20">
        <svg viewBox="0 0 420 230" className="mx-auto h-auto w-full max-w-md" role="img" aria-label="A single White Dragon tile lying apart from its set, beside a sprig of blue flowers">
          <ellipse cx="210" cy="206" rx="150" ry="10" fill="#214A73" opacity="0.06" />
          <g opacity="0.5"><TileArt face="east" x={34} y={92} scale={0.72} rotate={-4} /></g>
          <g opacity="0.5"><TileArt face="south" x={302} y={96} scale={0.72} rotate={5} /></g>
          <g className="anim-rise"><TileArt face="white-dragon" x={158} y={30} scale={1.05} rotate={9} /></g>
        </svg>
        <p className="eyebrow mt-6">Error 404</p>
        <h1 className="mt-3 text-4xl font-semibold text-navy sm:text-5xl">This tile has wandered off the table</h1>
        <p className="lede mx-auto mt-4 max-w-xl">The page you were looking for isn&rsquo;t here. It may have moved, or the link may have a small typo.</p>
        <GoldRule className="mx-auto mt-8" />
        <p className="mt-8"><Swash className="script text-[1.9rem] text-navy">There&rsquo;s still a seat for you at our table.</Swash></p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn btn-primary">Back to the Home Page</Link>
          <Link href="/events" className="btn btn-secondary">See Upcoming Events</Link>
        </div>
        
      </section>
    </SiteChrome>
  );
}
