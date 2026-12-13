import { FloralSpray } from "@/components/brand/Botanicals";
import { GoldRule, Heart, Mountains } from "@/components/brand/Ornaments";
import { Tile } from "@/components/brand/Tile";

/** An empty, gold-matted picture frame holding a small illustration. */
function Mat({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div aria-hidden="true" className={`bg-paper p-3 shadow-[0_18px_40px_-28px_rgb(5_38_67/0.45)] ring-1 ring-champagne/70 ${className}`}>
      <div className="relative flex h-full items-center justify-center overflow-hidden border border-champagne/60 bg-linear-to-b from-mist/80 to-cream">{children}</div>
    </div>
  );
}

/**
 * Shown until real photos are uploaded: a gallery wall of empty frames
 * around a caption card. Illustrations only, never stand-in "photos".
 */
export function GalleryPlaceholder() {
  return (
    <div className="relative mx-auto max-w-5xl">
      <div className="grid items-center gap-6 md:grid-cols-[0.8fr_1.3fr_0.8fr] md:gap-8">
        <Mat className="hidden aspect-[3/4] -rotate-2 md:block">
          <Tile face="green-dragon" className="tile-lift h-auto w-[46%] -rotate-6" />
          <FloralSpray className="absolute -bottom-2 -left-4 h-16 w-auto" mirror />
        </Mat>

        <div className="relative bg-paper p-[8px] ring-1 ring-champagne">
          <div className="flex flex-col items-center border border-champagne/70 px-6 py-12 text-center sm:px-10">
            <Mountains variant="crest" className="h-auto w-40" />
            <p className="script mt-1 text-[2.6rem] leading-none text-navy">Photos coming soon</p>
            <GoldRule className="mt-4" width="w-12" />
            <p className="mt-5 max-w-xs text-[0.95rem] text-navy-soft">Snapshots from our gatherings will hang here: the tables, the tiles and the good company.</p>
          </div>
        </div>

        <Mat className="hidden aspect-[3/4] rotate-2 md:block">
          <Mountains variant="crest" className="absolute inset-x-[-25%] top-[24%] h-auto w-[150%] max-w-none" />
          <Heart className="absolute bottom-[22%] left-1/2 h-3 w-3 -translate-x-1/2" />
        </Mat>
      </div>
    </div>
  );
}
