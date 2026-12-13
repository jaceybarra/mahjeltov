import Link from "next/link";
import { AdminTitle, Badge, Empty, Panel } from "@/components/admin/ui";
import { getStore } from "@/lib/data/store";
import { formatDate, formatTimeRange } from "@/lib/time";
import type { SeatCounts } from "@/lib/data/store";
import type { ClubEvent } from "@/lib/types";

export const metadata = { title: "Events" };

export default async function AdminEvents() {
  const store = await getStore();
  const [events, counts] = await Promise.all([store.listEvents(), store.seatCounts()]);
  const now = Date.now();
  const upcoming = events.filter((e) => new Date(e.endsAt).getTime() >= now).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const past = events.filter((e) => new Date(e.endsAt).getTime() < now).sort((a, b) => b.startsAt.localeCompare(a.startsAt));

  return (
    <>
      <AdminTitle
        title="Events"
        intro="Create gatherings, see who's coming and manage the waitlist."
        actions={<Link href="/admin/events/new" className="btn btn-primary">Create a new event</Link>}
      />
      <Panel title="Upcoming">
        {upcoming.length ? <EventTable events={upcoming} counts={counts} /> : <Empty>No upcoming events.</Empty>}
      </Panel>
      <Panel title="Past" className="mt-8">
        {past.length ? <EventTable events={past} counts={counts} past /> : <Empty>Past events will appear here.</Empty>}
      </Panel>
    </>
  );
}

function EventTable({ events, counts, past }: { events: ClubEvent[]; counts: SeatCounts; past?: boolean }) {
  return (
    <ul className="divide-y divide-champagne/50">
      {events.map((e) => {
        const c = counts[e.id] ?? { confirmed: 0, waitlisted: 0, held: 0 };
        return (
          <li key={e.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
            <div>
              <Link href={`/admin/events/${e.id}`} className="font-[family-name:var(--font-display)] text-2xl text-navy hover:underline">{e.title}</Link>
              <p className="text-sm text-navy-soft">{formatDate(e.startsAt)} · {formatTimeRange(e.startsAt, e.endsAt)}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {e.status === "draft" && <Badge tone="muted">Draft (hidden)</Badge>}
              {e.status === "cancelled" && <Badge tone="danger">Cancelled</Badge>}
              {e.isSample && <Badge tone="gold">Sample</Badge>}
              <Badge tone="navy">{c.confirmed} / {e.capacity} {past ? "attended" : "seats"}</Badge>
              {c.waitlisted > 0 && !past && <Badge tone="gold">{c.waitlisted} waiting</Badge>}
              <Link href={`/admin/events/${e.id}`} className="btn btn-secondary !min-h-10 !px-4">Manage</Link>
              <Link href={`/admin/events/new?from=${e.id}`} className="btn btn-quiet !min-h-10">Duplicate</Link>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
