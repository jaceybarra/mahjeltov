import "server-only";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { denverToUtcIso, utcIsoToDenverInputs } from "@/lib/time";
import type { ClubEvent, ContactMessage, GalleryPhoto, Member, Registration } from "@/lib/types";
import type { Store, SeatCounts } from "./store";

/**
 * DEVELOPMENT MODE store: a JSON file in .data/ so the whole site can be
 * explored and tested without any accounts. Nothing here is real club data,
 * and no emails are sent from this mode.
 */
type DB = {
  events: ClubEvent[];
  registrations: Registration[];
  members: Member[];
  messages: ContactMessage[];
  photos: GalleryPhoto[];
  content: Record<string, string>;
};

export const DEV_DATA_DIR = process.env.DEV_DATA_DIR || (process.env.VERCEL ? "/tmp/mahjletov-data" : path.join(process.cwd(), ".data"));
const FILE = path.join(DEV_DATA_DIR, "dev-store.json");
export const DEV_UPLOADS = path.join(DEV_DATA_DIR, "uploads");

const now = () => new Date().toISOString();
const token = () => randomBytes(24).toString("hex");

/** Clearly labelled sample events, placed a few weeks out from today. */
function sampleEvents(): ClubEvent[] {
  const inDays = (n: number) => {
    const { date } = utcIsoToDenverInputs(new Date(Date.now() + n * 86400000).toISOString());
    return date;
  };
  const base = {
    imageUrl: null, rsvpDeadline: null, waitlistEnabled: true, status: "published" as const, isSample: true,
    publicLocation: "A home in Traverse Mountain, Lehi", shareLocationOnConfirm: true,
    privateLocation: "123 Sample Lane, Lehi, UT (sample address: development mode only)",
    createdAt: now(), updatedAt: now(),
  };
  const d1 = inDays(18), d2 = inDays(32);
  return [
    {
      ...base, id: randomUUID(), slug: "sample-monthly-social",
      title: "Mahjletov Monthly Social (Sample)",
      eventType: "monthly-social", experienceLevel: "all", capacity: 16, price: "",
      description: "This is a SAMPLE event shown only in development mode so you can try the RSVP flow. Create real events from the organizer dashboard.",
      whatToBring: "",
      startsAt: denverToUtcIso(d1, "18:30"), endsAt: denverToUtcIso(d1, "21:00"),
      rsvpDeadline: denverToUtcIso(inDays(16), "21:00"),
    },
    {
      ...base, id: randomUUID(), slug: "sample-learn-to-play",
      title: "Learn to Play (Sample)",
      eventType: "learn-to-play", experienceLevel: "beginner", capacity: 4, price: "",
      description: "A SAMPLE beginner gathering for testing the waitlist. It holds only four seats so you can see what happens when it fills.",
      whatToBring: "",
      startsAt: denverToUtcIso(d2, "10:00"), endsAt: denverToUtcIso(d2, "12:00"),
    },
  ];
}

let cache: DB | null = null;
let chain: Promise<unknown> = Promise.resolve();

async function load(): Promise<DB> {
  if (cache) return cache;
  try {
    cache = JSON.parse(await readFile(FILE, "utf8")) as DB;
  } catch {
    cache = { events: sampleEvents(), registrations: [], members: [], messages: [], photos: [], content: {} };
    await save(cache);
  }
  return cache;
}
async function save(db: DB) {
  await mkdir(DEV_DATA_DIR, { recursive: true });
  await writeFile(FILE, JSON.stringify(db, null, 2));
}
/** Serialise every write so two RSVPs can never take the same last seat. */
function tx<T>(fn: (db: DB) => T | Promise<T>): Promise<T> {
  const run = chain.then(async () => {
    const db = await load();
    const out = await fn(db);
    await save(db);
    return out;
  });
  chain = run.catch(() => undefined);
  return run;
}
const read = async <T,>(fn: (db: DB) => T) => fn(await load());
const clone = <T,>(v: T): T => structuredClone(v);

function confirmedCount(db: DB, eventId: string) {
  return db.registrations.filter((r) => r.eventId === eventId && r.status === "confirmed").length;
}
function fill(db: DB, eventId: string): Registration[] {
  const e = db.events.find((x) => x.id === eventId);
  if (!e || e.status !== "published") return [];
  const promoted: Registration[] = [];
  const waiting = db.registrations.filter((r) => r.eventId === eventId && r.status === "waitlisted").sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  for (const r of waiting) {
    if (confirmedCount(db, eventId) >= e.capacity) break;
    r.status = "confirmed";
    r.updatedAt = now();
    promoted.push(clone(r));
  }
  return promoted;
}

export function createDevStore(): Store {
  return {
    listEvents: () => read((db) => clone(db.events)),
    getEvent: (id) => read((db) => clone(db.events.find((e) => e.id === id) ?? null)),
    getEventBySlug: (slug) => read((db) => clone(db.events.find((e) => e.slug === slug) ?? null)),
    createEvent: (input) =>
      tx((db) => {
        let slug = input.slug, n = 2;
        while (db.events.some((e) => e.slug === slug)) slug = `${input.slug}-${n++}`;
        const e: ClubEvent = { ...input, slug, id: randomUUID(), isSample: false, createdAt: now(), updatedAt: now() };
        db.events.push(e);
        return clone(e);
      }),
    updateEvent: (id, input) =>
      tx((db) => {
        const e = db.events.find((x) => x.id === id);
        if (!e) throw new Error("Event not found");
        if (input.slug && input.slug !== e.slug && db.events.some((x) => x.slug === input.slug)) delete input.slug;
        Object.assign(e, input, { updatedAt: now() });
        return clone(e);
      }),
    seatCounts: () =>
      read((db) => {
        const out: SeatCounts = {};
        for (const r of db.registrations) {
          out[r.eventId] ??= { confirmed: 0, waitlisted: 0 };
          if (r.status === "confirmed") out[r.eventId].confirmed++;
          if (r.status === "waitlisted") out[r.eventId].waitlisted++;
        }
        return out;
      }),

    register: (eventId, input) =>
      tx((db) => {
        const e = db.events.find((x) => x.id === eventId);
        if (!e) return { result: "not-found" as const };
        const t = Date.now();
        if (e.status !== "published" || new Date(e.startsAt).getTime() < t || (e.rsvpDeadline && new Date(e.rsvpDeadline).getTime() < t)) {
          return { result: "closed" as const };
        }
        const email = input.email.toLowerCase();
        const existing = db.registrations.find((r) => r.eventId === eventId && r.email.toLowerCase() === email && r.status !== "cancelled");
        if (existing) return { result: "duplicate" as const, registration: clone(existing) };
        const seat = confirmedCount(db, eventId) < e.capacity;
        if (!seat && !e.waitlistEnabled) return { result: "full" as const };
        const r: Registration = {
          ...input, email, id: randomUUID(), eventId, status: seat ? "confirmed" : "waitlisted",
          token: token(), createdAt: now(), updatedAt: now(),
        };
        db.registrations.push(r);
        return { result: r.status as "confirmed" | "waitlisted", registration: clone(r) };
      }),
    getRegistrationByToken: (tk) => read((db) => clone(db.registrations.find((r) => r.token === tk) ?? null)),
    cancelByToken: (tk) =>
      tx((db) => {
        const r = db.registrations.find((x) => x.token === tk);
        if (!r) return { result: "not-found" as const };
        if (r.status === "cancelled") return { result: "already-cancelled" as const };
        r.status = "cancelled";
        r.updatedAt = now();
        const promoted = fill(db, r.eventId);
        return { result: "cancelled" as const, registration: clone(r), promoted };
      }),
    listRegistrations: (eventId) => read((db) => clone(db.registrations.filter((r) => r.eventId === eventId).sort((a, b) => a.createdAt.localeCompare(b.createdAt)))),
    setRegistrationStatus: (id, status) =>
      tx((db) => {
        const r = db.registrations.find((x) => x.id === id);
        if (!r) throw new Error("Registration not found");
        r.status = status;
        r.updatedAt = now();
        return clone(r);
      }),
    fillFromWaitlist: (eventId) => tx((db) => fill(db, eventId)),

    upsertMember: (input) =>
      tx((db) => {
        const email = input.email.toLowerCase();
        const m = db.members.find((x) => x.email === email);
        if (m) {
          Object.assign(m, input, { email, updatedAt: now() });
          return { member: clone(m), isNew: false };
        }
        const nm: Member = { ...input, email, id: randomUUID(), createdAt: now(), updatedAt: now() };
        db.members.push(nm);
        return { member: clone(nm), isNew: true };
      }),
    listMembers: () => read((db) => clone([...db.members].sort((a, b) => b.createdAt.localeCompare(a.createdAt)))),
    deleteMember: (id) => tx((db) => void (db.members = db.members.filter((m) => m.id !== id))),

    createMessage: (input) =>
      tx((db) => {
        const m: ContactMessage = { ...input, id: randomUUID(), handled: false, createdAt: now() };
        db.messages.push(m);
        return clone(m);
      }),
    listMessages: () => read((db) => clone([...db.messages].sort((a, b) => b.createdAt.localeCompare(a.createdAt)))),
    setMessageHandled: (id, handled) =>
      tx((db) => {
        const m = db.messages.find((x) => x.id === id);
        if (m) m.handled = handled;
      }),

    listPhotos: () => read((db) => clone([...db.photos].sort((a, b) => a.sortOrder - b.sortOrder || b.createdAt.localeCompare(a.createdAt)))),
    addPhoto: async (file, meta) => {
      const id = randomUUID();
      const name = `${id}.${file.ext}`;
      await mkdir(DEV_UPLOADS, { recursive: true });
      await writeFile(path.join(DEV_UPLOADS, name), file.bytes);
      return tx((db) => {
        const p: GalleryPhoto = {
          id, url: `/api/dev-uploads/${name}`, storagePath: name, alt: meta.alt, caption: meta.caption,
          sortOrder: db.photos.length, createdAt: now(),
        };
        db.photos.push(p);
        return clone(p);
      });
    },
    updatePhoto: (id, meta) =>
      tx((db) => {
        const p = db.photos.find((x) => x.id === id);
        if (p) Object.assign(p, meta);
      }),
    deletePhoto: async (id) => {
      const p = await tx((db) => {
        const found = db.photos.find((x) => x.id === id);
        db.photos = db.photos.filter((x) => x.id !== id);
        return found;
      });
      if (p) await unlink(path.join(DEV_UPLOADS, path.basename(p.storagePath))).catch(() => undefined);
    },

    getContent: () => read((db) => clone(db.content)),
    setContent: (values) => tx((db) => void Object.assign(db.content, values)),
  };
}
