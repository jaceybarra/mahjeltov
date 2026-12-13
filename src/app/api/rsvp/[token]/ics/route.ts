import { config } from "@/lib/config";
import { getStore } from "@/lib/data/store";
import { buildIcs } from "@/lib/ics";

/**
 * A guest's personal calendar file. Reachable only with their private
 * reservation link; includes the address for confirmed guests when the
 * organizer has chosen to share it.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[a-f0-9]{48}$/.test(token)) return new Response("Not found", { status: 404 });
  const store = await getStore();
  const reg = await store.getRegistrationByToken(token);
  const e = reg && (await store.getEvent(reg.eventId));
  if (!reg || !e || reg.status === "cancelled") return new Response("Not found", { status: 404 });
  const showAddress = reg.status === "confirmed" && e.shareLocationOnConfirm && e.privateLocation;
  const body = buildIcs({
    uid: `${e.id}-${reg.id}@mahjletov`,
    title: reg.status === "waitlisted" ? `${e.title} (waitlist)` : e.title,
    description: `${e.description}\n\nYour reservation: ${config.siteUrl}/rsvp/${token}`.trim(),
    startsAt: e.startsAt,
    endsAt: e.endsAt,
    location: showAddress ? e.privateLocation : e.publicLocation || "Traverse Mountain, Lehi, Utah",
    url: `${config.siteUrl}/rsvp/${token}`,
    cancelled: e.status === "cancelled",
  });
  return new Response(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${e.slug}.ics"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
