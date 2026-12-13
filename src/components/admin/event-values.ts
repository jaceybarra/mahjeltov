import { utcIsoToDenverInputs } from "@/lib/time";
import type { ClubEvent } from "@/lib/types";

/** Turn a stored event into the strings the event form expects (Utah time). */
export function eventToFormValues(e: ClubEvent): Record<string, string> {
  const start = utcIsoToDenverInputs(e.startsAt);
  const end = utcIsoToDenverInputs(e.endsAt);
  const deadline = e.rsvpDeadline ? utcIsoToDenverInputs(e.rsvpDeadline) : { date: "", time: "" };
  return {
    id: e.id, title: e.title, eventType: e.eventType, experienceLevel: e.experienceLevel,
    description: e.description, whatToBring: e.whatToBring,
    date: start.date, startTime: start.time, endTime: end.time,
    rsvpDeadlineDate: deadline.date, rsvpDeadlineTime: deadline.time,
    capacity: String(e.capacity), price: e.price,
    seatPrice: e.seatPriceCents ? (e.seatPriceCents % 100 ? (e.seatPriceCents / 100).toFixed(2) : String(e.seatPriceCents / 100)) : "",
    refundOnCancel: e.refundOnCancel ? "on" : "", publicLocation: e.publicLocation, privateLocation: e.privateLocation,
    shareLocationOnConfirm: e.shareLocationOnConfirm ? "on" : "", waitlistEnabled: e.waitlistEnabled ? "on" : "",
    imageUrl: e.imageUrl ?? "", status: e.status,
  };
}
