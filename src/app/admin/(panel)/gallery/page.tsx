/* eslint-disable @next/next/no-img-element */
import { deletePhoto, updatePhoto } from "@/app/admin/actions";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { PhotoUpload } from "@/components/admin/PhotoUpload";
import { AdminTitle, Empty, Panel } from "@/components/admin/ui";
import { getStore } from "@/lib/data/store";

export const metadata = { title: "Gallery" };

export default async function GalleryAdmin() {
  const photos = await (await getStore()).listPhotos();
  return (
    <>
      <AdminTitle title="Gallery" intro="Add photos from your gatherings. Please only share photos that the people in them are happy to have online." />
      <Panel title="Add photos"><PhotoUpload /></Panel>
      <Panel title={`On the website (${photos.length})`} className="mt-8">
        {photos.length === 0 ? <Empty>No photos yet. Until you add some, the website shows illustrated tiles and a “Photos coming soon” note.</Empty> : (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {photos.map((p) => (
              <li key={p.id} className="border border-champagne/60 bg-cream p-3">
                <img src={p.url} alt={p.alt} className="aspect-[4/3] w-full object-cover" loading="lazy" />
                <form action={updatePhoto} className="mt-3 space-y-3">
                  <input type="hidden" name="id" value={p.id} />
                  <label className="block text-sm">
                    <span className="field-label">Description</span>
                    <input name="alt" defaultValue={p.alt} className="field-input" required />
                  </label>
                  <label className="block text-sm">
                    <span className="field-label">Caption (optional)</span>
                    <input name="caption" defaultValue={p.caption} className="field-input" />
                  </label>
                  <label className="block text-sm">
                    <span className="field-label">Order</span>
                    <input name="sortOrder" type="number" defaultValue={p.sortOrder} className="field-input" />
                    <span className="field-hint block">Lower numbers show first.</span>
                  </label>
                  <button type="submit" className="btn btn-secondary !min-h-10 w-full">Save</button>
                </form>
                <form action={deletePhoto} className="mt-2 text-center">
                  <input type="hidden" name="id" value={p.id} />
                  <ConfirmButton message="Delete this photo from the website?">Delete photo</ConfirmButton>
                </form>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
