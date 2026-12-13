import Link from "next/link";
import { AdminTitle, Badge, Empty, Panel } from "@/components/admin/ui";
import { getStore, registrationState } from "@/lib/data/store";
import { formatDate, formatTimeRange, formatShortDate } from "@/lib/time";

export const metadata = { title: "Overview" };

export default async function AdminHome() {
  const store = await getStore();
  const [events, counts, members, messages] = await Promise.all([store.listEvents(), store.seatCounts(), store.listMembers(), store.listMessages()]);
  const now = Date.now();
  const upcoming = events.filter((e) => new Date(e.endsAt).getTime() >= now && e.status !== "cancelled").sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const unread = messages.filter((m) => !m.handled);
  const weekAgo = now - 7 * 86400000;
  const newMembers = members.filter((m) => new Date(m.createdAt).getTime() >= weekAgo);

  return (
    <>
      <AdminTitle
        title="Welcome back"
        intro="Here's what's happening with the club."
        actions={<Link href="/admin/events/new" className="btn btn-primary">Create a new event</Link>}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Upcoming events" value={upcoming.length} href="/admin/events" />
        <Stat label="Club sign-ups" value={members.length} note={newMembers.length ? `${newMembers.length} new this week` : undefined} href="/admin/members" />
        <Stat label="Unread messages" value={unread.length} href="/admin/messages" />
      </div>

      <Panel title="Coming up" className="mt-8">
        {upcoming.length === 0 ? (
          <Empty>
            Nothing on the calendar yet. <Link href="/admin/events/new" className="text-navy underline decoration-champagne underline-offset-4">Create your next social</Link>.
          </Empty>
        ) : (
          <ul className="divide-y divide-champagne/50">
            {upcoming.map((e) => {
              const c = counts[e.id] ?? { confirmed: 0, waitlisted: 0, held: 0 };
              const state = registrationState(e, c.confirmed + c.held);
              return (
                <li key={e.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                  <div>
                    <Link href={`/admin/events/${e.id}`} className="font-[family-name:var(--font-display)] text-2xl text-navy hover:underline">{e.title}</Link>
                    <p className="text-sm text-navy-soft">{formatDate(e.startsAt)} · {formatTimeRange(e.startsAt, e.endsAt)}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {e.status === "draft" && <Badge tone="muted">Draft (hidden)</Badge>}
                    {e.isSample && <Badge tone="gold">Sample</Badge>}
                    <Badge tone={state === "open" ? "sage" : "navy"}>{c.confirmed} / {e.capacity} seats</Badge>
                    {c.waitlisted > 0 && <Badge tone="gold">{c.waitlisted} waiting</Badge>}
                    <Link href={`/admin/events/${e.id}`} className="btn btn-secondary !min-h-10 !px-4">Manage</Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <Panel title="Newest sign-ups">
          {members.length === 0 ? <Empty>No sign-ups yet.</Empty> : (
            <ul className="space-y-3">
              {members.slice(0, 5).map((m) => (
                <li key={m.id} className="flex justify-between gap-3">
                  <span>{m.firstName} {m.lastName}</span>
                  <span className="text-sm text-navy-soft">{formatShortDate(m.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Quick guide">
          <ol className="list-decimal space-y-2 pl-5 text-navy-soft">
            <li><strong className="text-navy">New social:</strong> Events → Create a new event, or open last month&rsquo;s and choose “Duplicate”.</li>
            <li><strong className="text-navy">Who&rsquo;s coming:</strong> open an event to see the guest list and waitlist, or download it as a spreadsheet.</li>
            <li><strong className="text-navy">Photos:</strong> Gallery → choose photos from your phone or computer.</li>
            <li><strong className="text-navy">Wording:</strong> Site words → change the welcome text, your story and links.</li>
          </ol>
        </Panel>
      </div>
    </>
  );
}

function Stat({ label, value, note, href }: { label: string; value: number; note?: string; href: string }) {
  return (
    <Link href={href} className="group block border border-champagne/70 bg-paper p-6 hover:border-navy">
      <p className="text-[0.72rem] font-semibold tracking-[0.2em] text-navy-soft uppercase">{label}</p>
      <p className="nums mt-2 font-[family-name:var(--font-display)] text-5xl text-navy">{value}</p>
      {note && <p className="mt-1 text-sm text-sage-deep">{note}</p>}
    </Link>
  );
}
