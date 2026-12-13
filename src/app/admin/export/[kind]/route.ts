import { getAdminSession } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
import { getStore, slugify } from "@/lib/data/store";
import { formatDate, formatTime } from "@/lib/time";
import { CONTACT_PREFS, INTERESTS, PLAYER_EXPERIENCE, type PaymentStatus, type RegistrationStatus } from "@/lib/types";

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
    const order: Record<RegistrationStatus, number> = { confirmed: 0, pending_payment: 1, waitlisted: 2, cancelled: 3, expired: 4 };
    const label: Record<RegistrationStatus, string> = { confirmed: "Guest", pending_payment: "Seat held (awaiting payment)", waitlisted: "Waitlist", cancelled: "Cancelled", expired: "Hold expired" };
    const pay: Record<PaymentStatus, string> = { none: "", pending: "Awaiting payment", paid: "Paid", refunded: "Refunded" };
    regs.sort((a, b) => order[a.status] - order[b.status] || a.createdAt.localeCompare(b.createdAt));
    const csv = toCsv([
      ["Status", "First name", "Last name", "Email", "Phone", "Experience", "Note", "RSVP'd", "Payment", "Amount", "Paid on"],
      ...regs.map((r) => [
        label[r.status],
        r.firstName, r.lastName, r.email, r.phone, r.experience ? PLAYER_EXPERIENCE[r.experience] : "", r.note,
        `${formatDate(r.createdAt)} ${formatTime(r.createdAt)}`,
        pay[r.paymentStatus], r.amountCents && r.paymentStatus !== "none" ? (r.amountCents / 100).toFixed(2) : "",
        r.paidAt ? `${formatDate(r.paidAt)} ${formatTime(r.paidAt)}` : "",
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
