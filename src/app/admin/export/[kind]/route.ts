import { getAdminSession } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
import { getStore, slugify } from "@/lib/data/store";
import { formatDate, formatTime } from "@/lib/time";
import { CONTACT_PREFS, INTERESTS, PLAYER_EXPERIENCE } from "@/lib/types";

/** Spreadsheet downloads for the organizer. Signed-in organizers only. */
export async function GET(req: Request, { params }: { params: Promise<{ kind: string }> }) {
  if (!(await getAdminSession())) return new Response("Please sign in.", { status: 401 });
  const { kind } = await params;
  const store = await getStore();
  const stamp = new Date().toISOString().slice(0, 10);

  if (kind === "members") {
    const members = await store.listMembers();
    const csv = toCsv([
      ["First name", "Last name", "Email", "Phone", "Experience", "Interests", "Contact by", "Consent", "Note", "Joined"],
      ...members.map((m) => [
        m.firstName, m.lastName, m.email, m.phone, PLAYER_EXPERIENCE[m.experience] ?? m.experience,
        m.interests.map((i) => INTERESTS[i] ?? i).join("; "), m.contactPrefs.map((p) => CONTACT_PREFS[p] ?? p).join("; "),
        m.consent ? "Yes" : "No", m.note, `${formatDate(m.createdAt)} ${formatTime(m.createdAt)}`,
      ]),
    ]);
    return file(csv, `mahjletov-club-signups-${stamp}.csv`);
  }

  if (kind === "registrations") {
    const id = new URL(req.url).searchParams.get("event") ?? "";
    const e = await store.getEvent(id);
    if (!e) return new Response("Event not found", { status: 404 });
    const regs = await store.listRegistrations(id);
    const order = { confirmed: 0, waitlisted: 1, cancelled: 2 };
    regs.sort((a, b) => order[a.status] - order[b.status] || a.createdAt.localeCompare(b.createdAt));
    const csv = toCsv([
      ["Status", "First name", "Last name", "Email", "Phone", "Experience", "Note", "RSVP'd"],
      ...regs.map((r) => [
        r.status === "confirmed" ? "Guest" : r.status === "waitlisted" ? "Waitlist" : "Cancelled",
        r.firstName, r.lastName, r.email, r.phone, r.experience ? PLAYER_EXPERIENCE[r.experience] : "", r.note,
        `${formatDate(r.createdAt)} ${formatTime(r.createdAt)}`,
      ]),
    ]);
    return file(csv, `${slugify(e.title)}-guests-${stamp}.csv`);
  }

  return new Response("Not found", { status: 404 });
}

function file(body: string, name: string) {
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
