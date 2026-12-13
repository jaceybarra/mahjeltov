import "server-only";
import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { config } from "@/lib/config";
import type { ClubEvent, ContactMessage, GalleryPhoto, Member, Registration } from "@/lib/types";
import { offerHoldUntil, type Store, type SeatCounts, type EventInput } from "./store";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>;

const eventFromRow = (r: Row): ClubEvent => ({
  id: r.id, slug: r.slug, title: r.title, eventType: r.event_type, description: r.description,
  whatToBring: r.what_to_bring, startsAt: new Date(r.starts_at).toISOString(), endsAt: new Date(r.ends_at).toISOString(),
  rsvpDeadline: r.rsvp_deadline ? new Date(r.rsvp_deadline).toISOString() : null, imageUrl: r.image_url,
  experienceLevel: r.experience_level, capacity: r.capacity, price: r.price, publicLocation: r.public_location,
  privateLocation: r.private_location, shareLocationOnConfirm: r.share_location_on_confirm,
  waitlistEnabled: r.waitlist_enabled, status: r.status, isSample: r.is_sample, createdAt: r.created_at, updatedAt: r.updated_at,
  seatPriceCents: r.seat_price_cents ?? null, refundOnCancel: Boolean(r.refund_on_cancel),
});
const eventToRow = (e: Partial<EventInput>): Row => {
  const map: Record<string, string> = {
    slug: "slug", title: "title", eventType: "event_type", description: "description", whatToBring: "what_to_bring",
    startsAt: "starts_at", endsAt: "ends_at", rsvpDeadline: "rsvp_deadline", imageUrl: "image_url",
    experienceLevel: "experience_level", capacity: "capacity", price: "price", publicLocation: "public_location",
    privateLocation: "private_location", shareLocationOnConfirm: "share_location_on_confirm",
    waitlistEnabled: "waitlist_enabled", status: "status", seatPriceCents: "seat_price_cents", refundOnCancel: "refund_on_cancel",
  };
  const out: Row = {};
  for (const [k, v] of Object.entries(e)) if (k in map && v !== undefined) out[map[k]] = v;
  return out;
};
const regFromRow = (r: Row): Registration => ({
  id: r.id, eventId: r.event_id, firstName: r.first_name, lastName: r.last_name, email: r.email, phone: r.phone,
  experience: r.experience, note: r.note, status: r.status, token: r.token, createdAt: r.created_at, updatedAt: r.updated_at,
  paymentStatus: r.payment_status ?? "none", amountCents: r.amount_cents ?? null, stripeSessionId: r.stripe_session_id ?? null,
  stripePaymentIntent: r.stripe_payment_intent ?? null, paidAt: r.paid_at ?? null,
  holdExpiresAt: r.hold_expires_at ? new Date(r.hold_expires_at).toISOString() : null,
});
const memberFromRow = (r: Row): Member => ({
  id: r.id, firstName: r.first_name, lastName: r.last_name, email: r.email, phone: r.phone, experience: r.experience,
  interests: r.interests ?? [], contactPrefs: r.contact_prefs ?? [], consent: r.consent, note: r.note,
  createdAt: r.created_at, updatedAt: r.updated_at,
});
const photoFromRow = (r: Row): GalleryPhoto => ({
  id: r.id, url: r.url, storagePath: r.storage_path, alt: r.alt, caption: r.caption, sortOrder: r.sort_order, createdAt: r.created_at,
});
const msgFromRow = (r: Row): ContactMessage => ({ id: r.id, name: r.name, email: r.email, message: r.message, handled: r.handled, createdAt: r.created_at });

// Results are mapped by hand below, so the raw rows are loosely typed.
function check({ data, error }: { data: any; error: { message: string } | null }): any {
  if (error) throw new Error(`Database error: ${error.message}`);
  return data;
}

export function createSupabaseStore(): Store {
  const db: SupabaseClient = createClient(config.supabase.url!, config.supabase.serviceRoleKey!, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });

  const getReg = async (id: string) => regFromRow(check(await db.from("registrations").select("*").eq("id", id).single()));
  const getRegs = async (ids?: string[] | null) =>
    ids?.length ? (check(await db.from("registrations").select("*").in("id", ids).order("created_at")) as Row[]).map(regFromRow) : [];

  return {
    listEvents: async () => check(await db.from("events").select("*").order("starts_at")).map(eventFromRow),
    getEvent: async (id) => {
      const r = check(await db.from("events").select("*").eq("id", id).maybeSingle());
      return r ? eventFromRow(r) : null;
    },
    getEventBySlug: async (slug) => {
      const r = check(await db.from("events").select("*").eq("slug", slug).maybeSingle());
      return r ? eventFromRow(r) : null;
    },
    createEvent: async (input) => {
      let slug = input.slug;
      for (let n = 2; check(await db.from("events").select("id").eq("slug", slug).maybeSingle()); n++) slug = `${input.slug}-${n}`;
      return eventFromRow(check(await db.from("events").insert(eventToRow({ ...input, slug })).select("*").single()));
    },
    updateEvent: async (id, input) => {
      const row: Row = { ...eventToRow(input), updated_at: new Date().toISOString() };
      if (row.slug) {
        const clash = check(await db.from("events").select("id").eq("slug", row.slug).neq("id", id).maybeSingle());
        if (clash) delete row.slug;
      }
      return eventFromRow(check(await db.from("events").update(row).eq("id", id).select("*").single()));
    },
    seatCounts: async () => {
      const out: SeatCounts = {};
      for (const r of check(await db.from("event_seat_counts").select("*")) as Row[]) out[r.event_id] = { confirmed: r.confirmed, waitlisted: r.waitlisted, held: r.held ?? 0 };
      return out;
    },

    register: async (eventId, i) => {
      const rows = check(
        await db.rpc("register_for_event", {
          p_event_id: eventId, p_first_name: i.firstName, p_last_name: i.lastName, p_email: i.email,
          p_phone: i.phone, p_experience: i.experience, p_note: i.note,
        }),
      ) as Row[];
      const { result, registration_id } = rows[0];
      if (result === "confirmed" || result === "waitlisted" || result === "payment" || result === "duplicate") {
        return { result, registration: await getReg(registration_id) };
      }
      return { result };
    },
    getRegistrationByToken: async (token) => {
      const r = check(await db.from("registrations").select("*").eq("token", token).maybeSingle());
      return r ? regFromRow(r) : null;
    },
    cancelByToken: async (token) => {
      const rows = check(await db.rpc("cancel_registration", { p_token: token })) as Row[];
      const { result, registration_id, previous_status, promoted_ids } = rows[0];
      if (result !== "cancelled") return { result };
      return { result, registration: await getReg(registration_id), previousStatus: previous_status, promoted: await getRegs(promoted_ids) };
    },
    listRegistrations: async (eventId) => check(await db.from("registrations").select("*").eq("event_id", eventId).order("created_at")).map(regFromRow),
    setRegistrationStatus: async (id, status) => {
      const before = await getReg(id);
      const row: Row = { status, updated_at: new Date().toISOString() };
      if (status !== "pending_payment") {
        row.hold_expires_at = null;
        if (before.paymentStatus === "pending") row.payment_status = "none";
      }
      return regFromRow(check(await db.from("registrations").update(row).eq("id", id).select("*").single()));
    },
    fillFromWaitlist: async (eventId) => (check(await db.rpc("fill_from_waitlist", { p_event_id: eventId })) as Row[]).map(regFromRow),
    getRegistration: async (id) => {
      const r = check(await db.from("registrations").select("*").eq("id", id).maybeSingle());
      return r ? regFromRow(r) : null;
    },

    attachCheckout: async (id, sessionId, holdExpiresAt) => {
      const r = check(
        await db.from("registrations")
          .update({ stripe_session_id: sessionId, hold_expires_at: holdExpiresAt, updated_at: new Date().toISOString() })
          .eq("id", id).eq("status", "pending_payment").select("*").maybeSingle(),
      );
      return r ? regFromRow(r) : null;
    },
    markPaid: async (id, info) => {
      const rows = check(
        await db.rpc("mark_registration_paid", {
          p_id: id, p_session_id: info.sessionId, p_payment_intent: info.paymentIntent, p_amount_cents: info.amountCents,
        }),
      ) as Row[];
      const result = rows[0].result as "confirmed" | "already" | "no-seat" | "not-found";
      if (result === "not-found") return { result };
      return { result, registration: await getReg(id) };
    },
    markRefunded: async (id) =>
      regFromRow(check(await db.from("registrations").update({ payment_status: "refunded", updated_at: new Date().toISOString() }).eq("id", id).select("*").single())),
    releaseExpiredHolds: async (eventId) => {
      const rows = check(await db.rpc("release_expired_holds", { p_event_id: eventId ?? null })) as Row[];
      const ids = (k: string) => rows.filter((r) => r.kind === k).map((r) => r.registration_id as string);
      return { expired: await getRegs(ids("expired")), promoted: await getRegs(ids("promoted")) };
    },
    offerSeat: async (id) => {
      const before = await getReg(id);
      const e = check(await db.from("events").select("*").eq("id", before.eventId).single());
      return regFromRow(
        check(
          await db.from("registrations")
            .update({
              status: "pending_payment", payment_status: "pending", amount_cents: e.seat_price_cents,
              hold_expires_at: offerHoldUntil({ startsAt: new Date(e.starts_at).toISOString() }), stripe_session_id: null,
              updated_at: new Date().toISOString(),
            })
            .eq("id", id).select("*").single(),
        ),
      );
    },

    upsertMember: async (m) => {
      const email = m.email.toLowerCase();
      const existing = check(await db.from("members").select("id").ilike("email", email).maybeSingle());
      const row = {
        first_name: m.firstName, last_name: m.lastName, email, phone: m.phone, experience: m.experience,
        interests: m.interests, contact_prefs: m.contactPrefs, consent: m.consent, note: m.note, updated_at: new Date().toISOString(),
      };
      if (existing) {
        return { member: memberFromRow(check(await db.from("members").update(row).eq("id", existing.id).select("*").single())), isNew: false };
      }
      return { member: memberFromRow(check(await db.from("members").insert(row).select("*").single())), isNew: true };
    },
    listMembers: async () => check(await db.from("members").select("*").order("created_at", { ascending: false })).map(memberFromRow),
    deleteMember: async (id) => void check(await db.from("members").delete().eq("id", id)),

    createMessage: async (m) => msgFromRow(check(await db.from("contact_messages").insert(m).select("*").single())),
    listMessages: async () => check(await db.from("contact_messages").select("*").order("created_at", { ascending: false })).map(msgFromRow),
    setMessageHandled: async (id, handled) => void check(await db.from("contact_messages").update({ handled }).eq("id", id)),

    listPhotos: async () => check(await db.from("gallery_photos").select("*").order("sort_order").order("created_at", { ascending: false })).map(photoFromRow),
    addPhoto: async (file, meta) => {
      const storagePath = `${new Date().getFullYear()}/${randomUUID()}.${file.ext}`;
      check(await db.storage.from("gallery").upload(storagePath, file.bytes, { contentType: file.contentType, upsert: false }));
      const url = db.storage.from("gallery").getPublicUrl(storagePath).data.publicUrl;
      const count = check(await db.from("gallery_photos").select("id", { count: "exact", head: true }).then((r) => ({ data: r.count ?? 0, error: r.error })));
      return photoFromRow(check(await db.from("gallery_photos").insert({ url, storage_path: storagePath, alt: meta.alt, caption: meta.caption, sort_order: count }).select("*").single()));
    },
    updatePhoto: async (id, meta) => {
      const row: Row = {};
      if (meta.alt !== undefined) row.alt = meta.alt;
      if (meta.caption !== undefined) row.caption = meta.caption;
      if (meta.sortOrder !== undefined) row.sort_order = meta.sortOrder;
      check(await db.from("gallery_photos").update(row).eq("id", id));
    },
    deletePhoto: async (id) => {
      const p = check(await db.from("gallery_photos").select("*").eq("id", id).maybeSingle());
      if (!p) return;
      await db.storage.from("gallery").remove([p.storage_path]);
      check(await db.from("gallery_photos").delete().eq("id", id));
    },

    getContent: async () => Object.fromEntries((check(await db.from("site_content").select("key,value")) as Row[]).map((r) => [r.key, r.value])),
    setContent: async (values) => {
      const rows = Object.entries(values).map(([key, value]) => ({ key, value, updated_at: new Date().toISOString() }));
      if (rows.length) check(await db.from("site_content").upsert(rows));
    },
  };
}
