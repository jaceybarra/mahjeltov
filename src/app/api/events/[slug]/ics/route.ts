import { config } from "@/lib/config";
import { getPublicEventBySlug } from "@/lib/data/store";
import { buildIcs } from "@/lib/ics";

/** Public calendar file: general location only, never a private address. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const e = await getPublicEventBySlug(slug);
  if (!e) return new Response("Not found", { status: 404 });
  const url = `${config.siteUrl}/events/${e.slug}`;
  const body = buildIcs({
    uid: `${e.id}@mahjletov`,
    title: e.title,
    description: `${e.description}\n\nDetails & RSVP: ${url}`.trim(),
    startsAt: e.startsAt,
    endsAt: e.endsAt,
    location: e.publicLocation || "Traverse Mountain, Lehi, Utah",
    url,
    cancelled: e.status === "cancelled",
  });
  return new Response(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${e.slug}.ics"`,
      "Cache-Control": "no-store",
    },
  });
}
