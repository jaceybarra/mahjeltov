import { deleteMember } from "@/app/admin/actions";
import { AdminTitle, Badge, Empty, Panel } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { getStore } from "@/lib/data/store";
import { formatShortDate } from "@/lib/time";
import { CONTACT_PREFS, INTERESTS, PLAYER_EXPERIENCE } from "@/lib/types";

export const metadata = { title: "Club sign-ups" };

export default async function Members() {
  const members = await (await getStore()).listMembers();
  return (
    <>
      <AdminTitle
        title="Club sign-ups"
        intro="Everyone who has joined the club list from the website. Download it to use in your email or text app."
        actions={<a href="/admin/export/members" className="btn btn-primary">Download list (CSV)</a>}
      />
      <Panel>
        {members.length === 0 ? <Empty>No one has signed up yet. Share the website and they&rsquo;ll appear here.</Empty> : (
          <ul className="divide-y divide-champagne/50">
            {members.map((m) => (
              <li key={m.id} className="grid gap-3 py-4 md:grid-cols-[1fr_auto] md:items-start">
                <div>
                  <p className="font-medium text-ink">
                    {m.firstName} {m.lastName} <span className="ml-2 text-sm font-normal text-navy-soft">joined {formatShortDate(m.createdAt)}</span>
                  </p>
                  <p className="text-sm text-navy-soft">
                    <a href={`mailto:${m.email}`} className="underline decoration-champagne underline-offset-4">{m.email}</a>
                    {m.phone && <> · <a href={`tel:${m.phone}`} className="underline decoration-champagne underline-offset-4">{m.phone}</a></>}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Badge tone="navy">{PLAYER_EXPERIENCE[m.experience]}</Badge>
                    {m.interests.map((i) => <Badge key={i} tone="sage">{INTERESTS[i]}</Badge>)}
                    {m.contactPrefs.map((p) => <Badge key={p} tone="muted">By {CONTACT_PREFS[p].toLowerCase()}</Badge>)}
                  </div>
                  {m.note && <p className="mt-2 text-sm italic text-ink/80">“{m.note}”</p>}
                </div>
                <form action={deleteMember}>
                  <input type="hidden" name="id" value={m.id} />
                  <ConfirmButton message={`Remove ${m.firstName} ${m.lastName} from the list? This can't be undone.`}>Remove</ConfirmButton>
                </form>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
