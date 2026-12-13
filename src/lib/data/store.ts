import "server-only";
import { isSupabaseConfigured } from "@/lib/config";
import type {
  ClubEvent, ContactMessage, GalleryPhoto, Member, PublicEvent, Registration, RegistrationState, RegistrationStatus,
} from "@/lib/types";

export type EventInput = Omit<ClubEvent, "id" | "createdAt" | "updatedAt" | "isSample">;
export type RegistrationInput = Pick<Registration, "firstName" | "lastName" | "email" | "phone" | "experience" | "note">;
export type MemberInput = Omit<Member, "id" | "createdAt" | "updatedAt">;

export type RegisterResult =
  | { result: "confirmed" | "waitlisted"; registration: Registration }
  | { result: "duplicate"; registration: Registration }
  | { result: "full" | "closed" | "not-found" };

export type CancelResult =
  | { result: "cancelled"; registration: Registration; promoted: Registration[] }
  | { result: "already-cancelled" | "not-found" };

export type SeatCounts = Record<string, { confirmed: number; waitlisted: number }>;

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

export function registrationState(e: ClubEvent, confirmed: number, now = Date.now()): RegistrationState {
  if (e.status === "cancelled") return "cancelled";
  if (new Date(e.endsAt).getTime() < now) return "past";
  if (new Date(e.startsAt).getTime() < now) return "closed";
  if (e.rsvpDeadline && new Date(e.rsvpDeadline).getTime() < now) return "closed";
  if (confirmed >= e.capacity) return e.waitlistEnabled ? "waitlist" : "full";
  return "open";
}

/** Strip private fields. The ONLY shape public pages may receive. */
export function toPublicEvent(e: ClubEvent, counts: SeatCounts): PublicEvent {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { privateLocation, ...rest } = e;
  const c = counts[e.id] ?? { confirmed: 0, waitlisted: 0 };
  return {
    ...rest,
    seatsTaken: c.confirmed,
    seatsLeft: Math.max(e.capacity - c.confirmed, 0),
    waitlistCount: c.waitlisted,
    registrationState: registrationState(e, c.confirmed),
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
