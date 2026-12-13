import "server-only";
import { isSupabaseConfigured } from "@/lib/config";
import type {
  ClubEvent, ContactMessage, GalleryPhoto, Member, PublicEvent, Registration, RegistrationState, RegistrationStatus,
} from "@/lib/types";

export type EventInput = Omit<ClubEvent, "id" | "createdAt" | "updatedAt" | "isSample">;
export type RegistrationInput = Pick<Registration, "firstName" | "lastName" | "email" | "phone" | "experience" | "note">;
export type MemberInput = Omit<Member, "id" | "createdAt" | "updatedAt">;

export type RegisterResult =
  /** "payment": a paid event; a seat is held while the guest pays. */
  | { result: "confirmed" | "waitlisted" | "payment"; registration: Registration }
  | { result: "duplicate"; registration: Registration }
  | { result: "full" | "closed" | "not-found" };

export type CancelResult =
  | { result: "cancelled"; registration: Registration; previousStatus: RegistrationStatus; promoted: Registration[] }
  | { result: "already-cancelled" | "not-found" };

/** held = seats held for guests who are paying right now (unexpired holds). */
export type SeatCounts = Record<string, { confirmed: number; waitlisted: number; held: number }>;

export type PaymentInfo = { sessionId: string; paymentIntent: string | null; amountCents: number };
export type MarkPaidResult =
  | { result: "confirmed" | "already"; registration: Registration }
  /** Paid, but the hold had lapsed and the seat was given away: the caller refunds. */
  | { result: "no-seat"; registration: Registration }
  | { result: "not-found" };
export type ReleaseResult = { expired: Registration[]; promoted: Registration[] };

/** How long a seat is held while a new guest is on the payment page. */
export const CHECKOUT_HOLD_MINUTES = 35;
/** How long a waitlisted guest has to pay once a seat is offered to them. */
export const OFFER_HOLD_HOURS = 24;

export { isPaidEvent } from "./paid";

/** When an offered seat's hold ends: a day, or when the event starts if sooner. */
export function offerHoldUntil(e: Pick<ClubEvent, "startsAt">, now = Date.now()): string {
  return new Date(Math.min(now + OFFER_HOLD_HOURS * 3600_000, new Date(e.startsAt).getTime())).toISOString();
}
export const checkoutHoldUntil = (now = Date.now()) => new Date(now + CHECKOUT_HOLD_MINUTES * 60_000).toISOString();

export const hasActiveHold = (r: Pick<Registration, "status" | "holdExpiresAt">, now = Date.now()) =>
  r.status === "pending_payment" && Boolean(r.holdExpiresAt) && new Date(r.holdExpiresAt!).getTime() > now;

/** Everything the site stores. Implemented by Supabase and by the dev file store. */
export interface Store {
  listEvents(): Promise<ClubEvent[]>;
  getEvent(id: string): Promise<ClubEvent | null>;
  getEventBySlug(slug: string): Promise<ClubEvent | null>;
  createEvent(input: EventInput): Promise<ClubEvent>;
  updateEvent(id: string, input: Partial<EventInput>): Promise<ClubEvent>;
  seatCounts(): Promise<SeatCounts>;

  register(eventId: string, input: RegistrationInput): Promise<RegisterResult>;
  getRegistrationByToken(token: string): Promise<Registration | null>;
  cancelByToken(token: string): Promise<CancelResult>;
  listRegistrations(eventId: string): Promise<Registration[]>;
  setRegistrationStatus(id: string, status: RegistrationStatus): Promise<Registration>;
  /** Move waitlisted guests into open seats (after a cancellation or capacity change). */
  fillFromWaitlist(eventId: string): Promise<Registration[]>;
  getRegistration(id: string): Promise<Registration | null>;

  /* Payments */
  /** Remember the Stripe Checkout session for a held seat (and how long the hold lasts). */
  attachCheckout(id: string, sessionId: string, holdExpiresAt: string): Promise<Registration | null>;
  /** Record a verified payment. Safe to call twice (webhook + return page). */
  markPaid(id: string, info: PaymentInfo): Promise<MarkPaidResult>;
  markRefunded(id: string): Promise<Registration>;
  /** Expire lapsed seat holds and offer the freed seats to the waitlist. */
  releaseExpiredHolds(eventId?: string): Promise<ReleaseResult>;
  /** Organizer: offer a waitlisted guest a seat with a payment link. */
  offerSeat(id: string): Promise<Registration>;

  upsertMember(input: MemberInput): Promise<{ member: Member; isNew: boolean }>;
  listMembers(): Promise<Member[]>;
  deleteMember(id: string): Promise<void>;

  createMessage(input: Pick<ContactMessage, "name" | "email" | "message">): Promise<ContactMessage>;
  listMessages(): Promise<ContactMessage[]>;
  setMessageHandled(id: string, handled: boolean): Promise<void>;

  listPhotos(): Promise<GalleryPhoto[]>;
  addPhoto(file: { bytes: Uint8Array; contentType: string; ext: string }, meta: { alt: string; caption: string }): Promise<GalleryPhoto>;
  updatePhoto(id: string, meta: Partial<Pick<GalleryPhoto, "alt" | "caption" | "sortOrder">>): Promise<void>;
  deletePhoto(id: string): Promise<void>;

  getContent(): Promise<Record<string, string>>;
  setContent(values: Record<string, string>): Promise<void>;
}

let storePromise: Promise<Store> | null = null;

export function getStore(): Promise<Store> {
  if (!storePromise) {
    storePromise = isSupabaseConfigured
      ? import("./supabase-store").then((m) => m.createSupabaseStore())
      : import("./dev-store").then((m) => m.createDevStore());
  }
  return storePromise;
}

/* ------------------------------------------------------------------------ */

/** `taken` counts confirmed guests plus seats held for guests who are paying. */
export function registrationState(e: ClubEvent, taken: number, now = Date.now()): RegistrationState {
  if (e.status === "cancelled") return "cancelled";
  if (new Date(e.endsAt).getTime() < now) return "past";
  if (new Date(e.startsAt).getTime() < now) return "closed";
  if (e.rsvpDeadline && new Date(e.rsvpDeadline).getTime() < now) return "closed";
  if (taken >= e.capacity) return e.waitlistEnabled ? "waitlist" : "full";
  return "open";
}

/** Strip private fields. The ONLY shape public pages may receive. */
export function toPublicEvent(e: ClubEvent, counts: SeatCounts): PublicEvent {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { privateLocation, ...rest } = e;
  const c = counts[e.id] ?? { confirmed: 0, waitlisted: 0, held: 0 };
  const taken = c.confirmed + c.held;
  return {
    ...rest,
    seatsTaken: taken,
    seatsLeft: Math.max(e.capacity - taken, 0),
    waitlistCount: c.waitlisted,
    registrationState: registrationState(e, taken),
  };
}

/** Published events that have not ended, soonest first. */
export async function getUpcomingPublicEvents(): Promise<PublicEvent[]> {
  const store = await getStore();
  const [events, counts] = await Promise.all([store.listEvents(), store.seatCounts()]);
  const now = Date.now();
  return events
    .filter((e) => e.status !== "draft" && new Date(e.endsAt).getTime() >= now)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    .map((e) => toPublicEvent(e, counts));
}

export async function getPastPublicEvents(limit = 6): Promise<PublicEvent[]> {
  const store = await getStore();
  const [events, counts] = await Promise.all([store.listEvents(), store.seatCounts()]);
  const now = Date.now();
  return events
    .filter((e) => e.status === "published" && new Date(e.endsAt).getTime() < now)
    .sort((a, b) => b.startsAt.localeCompare(a.startsAt))
    .slice(0, limit)
    .map((e) => toPublicEvent(e, counts));
}

export async function getPublicEventBySlug(slug: string): Promise<PublicEvent | null> {
  const store = await getStore();
  const e = await store.getEventBySlug(slug);
  if (!e || e.status === "draft") return null;
  return toPublicEvent(e, await store.seatCounts());
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "event";
}
