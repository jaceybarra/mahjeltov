import type { Metadata } from "next";
import Link from "next/link";
import { GalleryGrid } from "@/components/gallery/GalleryGrid";
import { GalleryPlaceholder } from "@/components/gallery/GalleryPlaceholder";
import { PageHeader } from "@/components/ui/PageHeader";
import { brand } from "@/content/site";
import { getStore } from "@/lib/data/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Gallery",
  description: "Moments from Mahjletov gatherings in Traverse Mountain, Lehi: tables, tiles and good company.",
  alternates: { canonical: "/gallery" },
};

export default async function GalleryPage() {
  const photos = await (await getStore()).listPhotos();
  return (
    <>
      <PageHeader eyebrow="Gallery" script="Around the table" title="Moments Worth Keeping" intro={<p>{brand.lines.stay}</p>} />
      <section aria-label="Photos" className="mx-auto max-w-6xl px-5 sm:px-8">
        {photos.length ? <GalleryGrid items={photos} /> : <GalleryPlaceholder />}
        <p className="mt-12 text-center text-navy-soft">
          Have a favorite photo from a gathering? <Link href="/contact" className="text-navy underline decoration-champagne underline-offset-4">Send us a note</Link>.
        </p>
      </section>
    </>
  );
}
