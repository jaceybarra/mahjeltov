import { toggleMessage } from "@/app/admin/actions";
import { AdminTitle, Badge, Empty, Panel } from "@/components/admin/ui";
import { getStore } from "@/lib/data/store";
import { formatDateTime } from "@/lib/time";

export const metadata = { title: "Messages" };

export default async function Messages() {
  const messages = await (await getStore()).listMessages();
  return (
    <>
      <AdminTitle title="Messages" intro="Notes sent through the website's contact form. Reply by email, then mark them as done." />
      <Panel>
        {messages.length === 0 ? <Empty>No messages yet.</Empty> : (
          <ul className="divide-y divide-champagne/50">
            {messages.map((m) => (
              <li key={m.id} className={`py-5 ${m.handled ? "opacity-70" : ""}`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="font-medium text-ink">
                    {m.name} <span className="text-sm font-normal text-navy-soft">· {formatDateTime(m.createdAt)}</span>
                  </p>
                  {m.handled ? <Badge tone="muted">Done</Badge> : <Badge tone="gold">New</Badge>}
                </div>
                <p className="mt-2 whitespace-pre-line text-ink">{m.message}</p>
                <div className="mt-3 flex flex-wrap gap-3">
                  <a href={`mailto:${m.email}?subject=${encodeURIComponent("Re: your note to Mahjletov")}`} className="btn btn-secondary !min-h-10 !px-4">Reply by email</a>
                  <form action={toggleMessage}>
                    <input type="hidden" name="id" value={m.id} />
                    <input type="hidden" name="handled" value={m.handled ? "false" : "true"} />
                    <button type="submit" className="btn btn-quiet !min-h-10">{m.handled ? "Mark as new" : "Mark as done"}</button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
