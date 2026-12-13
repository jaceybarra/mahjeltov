import Link from "next/link";
import { EventForm } from "@/components/admin/EventForm";
import { AdminTitle } from "@/components/admin/ui";
import { brand } from "@/content/site";
import { isPaymentsConfigured } from "@/lib/config";
import { getStore } from "@/lib/data/store";
import { eventToFormValues } from "@/components/admin/event-values";

export const metadata = { title: "New event" };

export default async function NewEvent({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const { from } = await searchParams;
  const source = from ? await (await getStore()).getEvent(from) : null;

  let initial: Record<string, string>;
  if (source) {
    // Duplicate: copy everything except the date, which she picks fresh.
    initial = { ...eventToFormValues(source), id: "", date: "", rsvpDeadlineDate: "", rsvpDeadlineTime: "", status: "published", title: source.title.replace(/\s*\(Sample\)$/, "") };
  } else {
    initial = {
      title: brand.monthlyEvent, eventType: "monthly-social", experienceLevel: "all", description: "", whatToBring: "",
      date: "", startTime: "18:30", endTime: "21:00", rsvpDeadlineDate: "", rsvpDeadlineTime: "",
      capacity: "16", price: "", seatPrice: "", refundOnCancel: "on", publicLocation: "Traverse Mountain, Lehi", privateLocation: "",
      shareLocationOnConfirm: "on", waitlistEnabled: "on", imageUrl: "", status: "published",
    };
  }

  return (
    <>
      <p className="mb-4 text-sm"><Link href="/admin/events" className="text-navy underline decoration-champagne underline-offset-4">← All events</Link></p>
      <AdminTitle
        title={source ? "Duplicate event" : "Create a new event"}
        intro={source ? <>Copied from “{source.title}”. Choose the new date, check the details, then create it.</> : "Fill in the details below. Everything can be changed later."}
      />
      <div className="max-w-3xl"><EventForm mode="create" initial={initial} paymentsReady={isPaymentsConfigured} /></div>
    </>
  );
}
