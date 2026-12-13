import type { ClubEvent } from "@/lib/types";

/** 1500 → "$15", 1250 → "$12.50" */
export function formatMoney(cents: number) {
  const whole = cents % 100 === 0;
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 }).format(cents / 100);
}

/** "15" or "15.50" (as typed by the organizer) → cents; "" → null. */
export function parseDollars(v: string): number | null {
  const t = v.trim().replace(/^\$/, "");
  if (!t) return null;
  return Math.round(Number(t) * 100);
}

/** Paid guests who cancel before this moment get an automatic refund (if the organizer turned that on). */
export const refundCutoff = (e: Pick<ClubEvent, "rsvpDeadline" | "startsAt">) => e.rsvpDeadline ?? e.startsAt;

export const autoRefundApplies = (e: Pick<ClubEvent, "refundOnCancel" | "rsvpDeadline" | "startsAt">, now = Date.now()) =>
  e.refundOnCancel && now < new Date(refundCutoff(e)).getTime();
