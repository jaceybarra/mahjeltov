import Link from "next/link";
import { notFound } from "next/navigation";
import { restoreEvent, setRegistration } from "@/app/admin/actions";
import { CancelEventPanel } from "@/components/admin/CancelEventPanel";
import { EventForm } from "@/components/admin/EventForm";
import { eventToFormValues } from "@/components/admin/event-values";
import { AdminTitle, Badge, Empty, Notice, Panel } from "@/components/admin/ui";
import { getStore, registrationState } from "@/lib/data/store";
import { formatDate, formatShortDate, formatTimeRange } from "@/lib/time";
import { PLAYER_EXPERIENCE, type Registration } from "@/lib/types";

export const metadata = { title: "Manage event" };

export default async function ManageEvent({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  const { id } = await params;
  const { saved } = await searchParams;
  const store = await getStore();
  const e = await store.getEvent(id);
  if (!e) notFound();
  const regs = await store.listRegistrations(id);
  const confirmed = regs.filter((r) => r.status === "confirmed");
  const waitlisted = regs.filter((r) => r.status === "waitlisted");
  const cancelled = regs.filter((r) => r.status === "cancelled");
  const state = registrationState(e, confirmed.length);

  return (
    <>
      <p className="mb-4 text-sm"><Link href="/admin/events" className="text-navy underline decoration-champagne underline-offset-4">← All events</Link></p>
      {saved === "created" && <Notice>Your event has been created{e.status === "published" ? " and is live on the website" : " as a draft"}.</Notice>}
      {saved === "restored" && <Notice>The event is published again.</Notice>}
      <AdminTitle
        title={e.title}
        intro={<>{formatDate(e.startsAt)} · {formatTimeRange(e.startsAt, e.endsAt)} {e.status === "cancelled" && <Badge tone="danger">Cancelled</Badge>} {e.status === "draft" && <Badge tone="muted">Draft (hidden)</Badge>}</>}
        actions={
          <>
            {e.status !== "draft" && <Link href={`/events/${e.slug}`} target="_blank" className="btn btn-secondary">View on website<span className="sr-only"> (opens in a new tab)</span></Link>}
            <Link href={`/admin/events/new?from=${e.id}`} className="btn btn-secondary">Duplicate</Link>
            <Link href={`/events/${e.slug}/invitation`} target="_blank" className="btn btn-quiet">Print invitation</Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Box label="Seats taken" value={`${confirmed.length} / ${e.capacity}`} />
        <Box label="On the waitlist" value={String(waitlisted.length)} />
        <Box label="RSVPs" value={state === "open" ? "Open" : state === "waitlist" ? "Full · waitlist open" : state === "full" ? "Full" : state === "past" ? "Event has passed" : state === "cancelled" ? "Cancelled" : "Closed"} />
      </div>

      <Panel title={`Guest list (${confirmed.length})`} className="mt-8">
        <div className="mb-4 flex flex-wrap gap-3">
          <a href={`/admin/export/registrations?event=${e.id}`} className="btn btn-secondary !min-h-10 !px-4">Download guest list (CSV)</a>
        </div>
        {confirmed.length ? <RegTable regs={confirmed} eventId={e.id} /> : <Empty>No one has RSVP&rsquo;d yet.</Empty>}
      </Panel>

      <Panel title={`Waitlist (${waitlisted.length})`} className="mt-8">
        <p className="mb-4 text-sm text-navy-soft">When a guest cancels, the first person here is moved in automatically and emailed. You can also give someone a seat yourself, even if that adds a chair.</p>
        {waitlisted.length ? <RegTable regs={waitlisted} eventId={e.id} waitlist /> : <Empty>The waitlist is empty.</Empty>}
      </Panel>

      {cancelled.length > 0 && (
        <details className="mt-8 border border-champagne/70 bg-paper p-5">
          <summary className="cursor-pointer font-sans text-[0.8rem] font-semibold tracking-[0.2em] uppercase">Cancelled RSVPs ({cancelled.length})</summary>
          <div className="mt-4"><RegTable regs={cancelled} eventId={e.id} cancelledList /></div>
        </details>
      )}

      <h2 className="mt-14 text-[2rem]">Edit details</h2>
      <p className="mb-6 text-navy-soft">Changes go live as soon as you save. If you add seats, waiting guests are moved in automatically.</p>
      <div className="max-w-3xl"><EventForm mode="edit" initial={eventToFormValues(e)} /></div>

      <div className="mt-14 max-w-3xl">
        {e.status === "cancelled" ? (
          <Panel title="This event is cancelled">
            <form action={restoreEvent}>
              <input type="hidden" name="id" value={e.id} />
              <button type="submit" className="btn btn-secondary">Publish it again</button>
            </form>
          </Panel>
        ) : (
          <CancelEventPanel id={e.id} guestCount={confirmed.length + waitlisted.length} />
        )}
      </div>
    </>
  );
}

function Box({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-champagne/70 bg-paper p-5">
      <p className="text-[0.72rem] font-semibold tracking-[0.2em] text-navy-soft uppercase">{label}</p>
      <p className="nums mt-1 font-[family-name:var(--font-display)] text-3xl text-navy">{value}</p>
    </div>
  );
}

function RegTable({ regs, eventId, waitlist, cancelledList }: { regs: Registration[]; eventId: string; waitlist?: boolean; cancelledList?: boolean }) {
  return (
    <ol className="divide-y divide-champagne/50">
      {regs.map((r, i) => (
        <li key={r.id} className="grid gap-3 py-4 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <p className="font-medium text-ink">
              {waitlist && <span className="nums mr-2 text-antique">#{i + 1}</span>}
              {r.firstName} {r.lastName}
              {r.experience && <span className="ml-2 text-sm font-normal text-navy-soft">· {PLAYER_EXPERIENCE[r.experience]}</span>}
            </p>
            <p className="text-sm text-navy-soft">
              <a href={`mailto:${r.email}`} className="underline decoration-champagne underline-offset-4">{r.email}</a>
              {r.phone && <> · <a href={`tel:${r.phone}`} className="underline decoration-champagne underline-offset-4">{r.phone}</a></>}
              {" "}· RSVP&rsquo;d {formatShortDate(r.createdAt)}
            </p>
            {r.note && <p className="mt-1 text-sm italic text-ink/80">“{r.note}”</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            {waitlist && <StatusButton r={r} eventId={eventId} status="confirmed" label="Give a seat" />}
            {cancelledList && <StatusButton r={r} eventId={eventId} status="waitlisted" label="Restore to waitlist" />}
            {!cancelledList && <StatusButton r={r} eventId={eventId} status="cancelled" label={waitlist ? "Remove" : "Cancel RSVP"} quiet />}
          </div>
        </li>
      ))}
    </ol>
  );
}

function StatusButton({ r, eventId, status, label, quiet }: { r: Registration; eventId: string; status: string; label: string; quiet?: boolean }) {
  return (
    <form action={setRegistration}>
      <input type="hidden" name="registrationId" value={r.id} />
      <input type="hidden" name="eventId" value={eventId} />
      <input type="hidden" name="status" value={status} />
      <button type="submit" className={`btn ${quiet ? "btn-quiet" : "btn-secondary"} !min-h-10 !px-4`}>
        {label}<span className="sr-only"> for {r.firstName} {r.lastName}</span>
      </button>
    </form>
  );
}
