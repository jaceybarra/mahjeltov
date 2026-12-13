"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { editableDefaults } from "@/content/site";
import { endSession, requireAdmin, verifyAndLogin } from "@/lib/auth";
import { getStore, slugify, type EventInput } from "@/lib/data/store";
import { eventCancelledEmail, rsvpEmail, sendEmail } from "@/lib/email";
import { rateLimited } from "@/lib/security";
import { isPaymentsConfigured } from "@/lib/config";
import { eventCancelledRefundLine } from "@/lib/email";
import { parseDollars } from "@/lib/money";
import { notifyPromoted as notifyPromotedFor, refundRegistration, releaseHolds } from "@/lib/payments";
import { expireCheckoutSession } from "@/lib/stripe";
import { denverToUtcIso } from "@/lib/time";
import { eventSchema, flattenErrors } from "@/lib/validation";
import type { Registration, RegistrationStatus } from "@/lib/types";
import type { FormState } from "@/app/actions";

const str = (f: FormData, k: string) => String(f.get(k) ?? "");

/* ------------------------------- Sign in ---------------------------------- */

export async function login(prev: FormState, form: FormData): Promise<FormState> {
  if (await rateLimited("login", 8, 15 * 60_000)) {
    return { status: "error", version: prev.version + 1, message: "Too many attempts. Please wait 15 minutes and try again." };
  }
  const res = await verifyAndLogin(str(form, "email"), str(form, "password"));
  if (!res.ok) return { status: "error", version: prev.version + 1, message: res.message, values: { email: str(form, "email") } };
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}

/* -------------------------------- Events ---------------------------------- */

function readEventForm(form: FormData) {
  const raw = {
    title: str(form, "title"),
    eventType: str(form, "eventType"),
    description: str(form, "description"),
    whatToBring: str(form, "whatToBring"),
    date: str(form, "date"),
    startTime: str(form, "startTime"),
    endTime: str(form, "endTime"),
    rsvpDeadlineDate: str(form, "rsvpDeadlineDate"),
    rsvpDeadlineTime: str(form, "rsvpDeadlineTime"),
    imageUrl: str(form, "imageUrl"),
    experienceLevel: str(form, "experienceLevel"),
    capacity: str(form, "capacity"),
    price: str(form, "price"),
    seatPrice: str(form, "seatPrice"),
    refundOnCancel: form.get("refundOnCancel") === "on",
    publicLocation: str(form, "publicLocation"),
    privateLocation: str(form, "privateLocation"),
    shareLocationOnConfirm: form.get("shareLocationOnConfirm") === "on",
    waitlistEnabled: form.get("waitlistEnabled") === "on",
    status: str(form, "status") || "published",
  };
  const values: Record<string, string> = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, typeof v === "boolean" ? (v ? "on" : "") : v]));
  return { raw, values };
}

function toEventInput(d: ReturnType<typeof eventSchema.parse>, slug: string): EventInput {
  const deadline = d.rsvpDeadlineDate ? denverToUtcIso(d.rsvpDeadlineDate, d.rsvpDeadlineTime || "23:59") : null;
  return {
    slug,
    title: d.title,
    eventType: d.eventType,
    description: d.description,
    whatToBring: d.whatToBring,
    startsAt: denverToUtcIso(d.date, d.startTime),
    endsAt: denverToUtcIso(d.date, d.endTime),
    rsvpDeadline: deadline,
    imageUrl: d.imageUrl || null,
    experienceLevel: d.experienceLevel,
    capacity: d.capacity,
    price: d.price,
    seatPriceCents: parseDollars(d.seatPrice) || null,
    refundOnCancel: d.refundOnCancel,
    publicLocation: d.publicLocation,
    privateLocation: d.privateLocation,
    shareLocationOnConfirm: d.shareLocationOnConfirm,
    waitlistEnabled: d.waitlistEnabled,
    status: d.status,
  };
}

async function notifyPromoted(eventId: string, promoted: Registration[]) {
  if (!promoted.length) return;
  const e = await (await getStore()).getEvent(eventId);
  if (e) await notifyPromotedFor(e, promoted);
}

function revalidateEvent(slug?: string) {
  revalidatePath("/");
  revalidatePath("/events");
  if (slug) revalidatePath(`/events/${slug}`);
  revalidatePath("/admin", "layout");
}

export async function createEvent(prev: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const { raw, values } = readEventForm(form);
  const parsed = eventSchema.safeParse(raw);
  if (!parsed.success) return { status: "error", version: prev.version + 1, message: "Please check the highlighted fields.", errors: flattenErrors(parsed.error), values };
  const slug = `${slugify(parsed.data.title)}-${parsed.data.date}`;
  const store = await getStore();
  const e = await store.createEvent(toEventInput(parsed.data, slug));
  revalidateEvent(e.slug);
  redirect(`/admin/events/${e.id}?saved=created`);
}

export async function updateEvent(prev: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const id = str(form, "id");
  const { raw, values } = readEventForm(form);
  const parsed = eventSchema.safeParse(raw);
  if (!parsed.success) return { status: "error", version: prev.version + 1, message: "Please check the highlighted fields.", errors: flattenErrors(parsed.error), values };
  const store = await getStore();
  const existing = await store.getEvent(id);
  if (!existing) return { status: "error", version: prev.version + 1, message: "That event no longer exists." };
  const input = toEventInput(parsed.data, existing.slug); // keep the link stable once shared
  const e = await store.updateEvent(id, input);
  // More seats or a re-opened waitlist? Move waiting guests in.
  const promoted = await store.fillFromWaitlist(id);
  await notifyPromoted(id, promoted);
  revalidateEvent(e.slug);
  return {
    status: "success", version: prev.version + 1,
    message: promoted.length
      ? `Saved. ${promoted.length} guest${promoted.length > 1 ? "s were" : " was"} ${e.seatPriceCents ? "offered an open seat (with a payment link)" : "moved from the waitlist into open seats"}.`
      : "Saved.",
  };
}

export async function cancelEvent(prev: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const id = str(form, "id");
  const notify = form.get("notify") === "on";
  const refundAll = form.get("refund") === "on";
  const note = str(form, "note").trim().slice(0, 1000);
  const store = await getStore();
  const e = await store.updateEvent(id, { status: "cancelled" });
  let sent = 0, notSent = 0, refunded = 0;
  const refundProblems: string[] = [];
  for (const r of await store.listRegistrations(id)) {
    // Close any payment page still open, so no one pays for a cancelled event.
    if (r.status === "pending_payment") {
      if (r.stripeSessionId && isPaymentsConfigured) await expireCheckoutSession(r.stripeSessionId);
      await store.setRegistrationStatus(r.id, "cancelled"); // release the held seat
    }
    let refundLine = "";
    if (refundAll && r.paymentStatus === "paid") {
      const res = await refundRegistration(r);
      if (res.ok) { refunded++; refundLine = eventCancelledRefundLine(res.cents); }
      else refundProblems.push(`${r.firstName} ${r.lastName} (${res.message})`);
    }
    if (notify && (r.status === "confirmed" || r.status === "waitlisted" || r.status === "pending_payment")) {
      const outcome = await sendEmail({ to: r.email, ...eventCancelledEmail(e, r, note, refundLine) });
      if (outcome === "sent") sent++;
      else notSent++;
    }
  }
  revalidateEvent(e.slug);
  revalidatePath(`/admin/events/${id}`);
  const emailNote = notify ? (notSent ? ` ${sent} email(s) sent; ${notSent} could not be sent (is email set up?).` : ` ${sent} guest(s) were emailed.`) : "";
  const refundNote = refundAll ? ` ${refunded} payment(s) refunded.${refundProblems.length ? ` Not refunded: ${refundProblems.join("; ")}. Refund these in your Stripe dashboard.` : ""}` : "";
  return { status: refundProblems.length ? "error" : "success", version: prev.version + 1, message: `The event is now marked as cancelled.${emailNote}${refundNote}` };
}

export async function restoreEvent(form: FormData) {
  await requireAdmin();
  const store = await getStore();
  const e = await store.updateEvent(str(form, "id"), { status: "published" });
  revalidateEvent(e.slug);
  redirect(`/admin/events/${e.id}?saved=restored`);
}

export async function setRegistration(form: FormData) {
  await requireAdmin();
  const id = str(form, "registrationId");
  const eventId = str(form, "eventId");
  const status = str(form, "status");
  if (!["confirmed", "waitlisted", "cancelled", "offer"].includes(status)) return;
  const store = await getStore();
  const before = await store.getRegistration(id);
  if (!before || before.eventId !== eventId) return;
  const e = await store.getEvent(eventId);
  if (!e) return;
  if (status === "offer") {
    // Paid event: hold a seat for this guest and email them a payment link.
    const r = await store.offerSeat(id);
    await sendEmail({ to: r.email, ...rsvpEmail("offered", e, r) });
  } else {
    if (before.status === "pending_payment" && before.stripeSessionId && isPaymentsConfigured) await expireCheckoutSession(before.stripeSessionId);
    const r = await store.setRegistrationStatus(id, status as RegistrationStatus);
    if (status === "confirmed" && before.status !== "confirmed") await sendEmail({ to: r.email, ...rsvpEmail("promoted", e, r) });
    if (status === "cancelled" && (before.status === "confirmed" || before.status === "pending_payment")) await notifyPromoted(eventId, await store.fillFromWaitlist(eventId));
  }
  revalidateEvent(e.slug);
  revalidatePath(`/admin/events/${eventId}`);
}

export async function refundGuest(form: FormData) {
  await requireAdmin();
  const id = str(form, "registrationId");
  const eventId = str(form, "eventId");
  const store = await getStore();
  const r = await store.getRegistration(id);
  if (!r || r.eventId !== eventId) return;
  const res = await refundRegistration(r);
  revalidatePath(`/admin/events/${eventId}`);
  redirect(`/admin/events/${eventId}?refund=${res.ok ? "ok" : "failed"}`);
}

/** Organizer page load: let lapsed seat holds go to the waitlist. */
export async function sweepHolds(eventId: string) {
  await requireAdmin();
  return releaseHolds(eventId);
}

/* -------------------------------- Members --------------------------------- */

export async function deleteMember(form: FormData) {
  await requireAdmin();
  await (await getStore()).deleteMember(str(form, "id"));
  revalidatePath("/admin/members");
}

/* -------------------------------- Messages -------------------------------- */

export async function toggleMessage(form: FormData) {
  await requireAdmin();
  await (await getStore()).setMessageHandled(str(form, "id"), form.get("handled") === "true");
  revalidatePath("/admin/messages");
  revalidatePath("/admin");
}

/* -------------------------------- Gallery --------------------------------- */

const IMAGE_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" };
const MAX_BYTES = 10 * 1024 * 1024;

/** Check the file really is an image by its first bytes, not just its name. */
function sniff(bytes: Uint8Array): string | null {
  const h = (n: number) => bytes[n];
  if (h(0) === 0xff && h(1) === 0xd8 && h(2) === 0xff) return "image/jpeg";
  if (h(0) === 0x89 && h(1) === 0x50 && h(2) === 0x4e && h(3) === 0x47) return "image/png";
  if (String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "image/webp";
  if (String.fromCharCode(...bytes.slice(4, 12)).startsWith("ftypavi")) return "image/avif";
  return null;
}

export async function uploadPhotos(prev: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const files = form.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
  const alt = str(form, "alt").trim();
  const caption = str(form, "caption").trim().slice(0, 140);
  if (!files.length) return { status: "error", version: prev.version + 1, message: "Please choose at least one photo." };
  if (!alt) return { status: "error", version: prev.version + 1, message: "Please describe the photo(s) for people using screen readers.", errors: { alt: "A short description is required." } };
  const store = await getStore();
  let added = 0;
  const problems: string[] = [];
  for (const f of files.slice(0, 12)) {
    if (f.size > MAX_BYTES) { problems.push(`${f.name} is larger than 10 MB`); continue; }
    const bytes = new Uint8Array(await f.arrayBuffer());
    const type = sniff(bytes);
    if (!type) { problems.push(`${f.name} isn't a JPG, PNG, WebP or AVIF photo`); continue; }
    await store.addPhoto({ bytes, contentType: type, ext: IMAGE_TYPES[type] }, { alt: alt.slice(0, 300), caption });
    added++;
  }
  revalidatePath("/gallery");
  revalidatePath("/");
  revalidatePath("/admin/gallery");
  return {
    status: added ? "success" : "error",
    version: prev.version + 1,
    message: `${added ? `${added} photo${added > 1 ? "s" : ""} added.` : "No photos were added."}${problems.length ? ` ${problems.join("; ")}.` : ""}`,
  };
}

export async function updatePhoto(form: FormData) {
  await requireAdmin();
  const alt = str(form, "alt").trim();
  await (await getStore()).updatePhoto(str(form, "id"), {
    ...(alt ? { alt: alt.slice(0, 300) } : {}),
    caption: str(form, "caption").trim().slice(0, 140),
    sortOrder: Number(str(form, "sortOrder")) || 0,
  });
  revalidatePath("/gallery");
  revalidatePath("/admin/gallery");
}

export async function deletePhoto(form: FormData) {
  await requireAdmin();
  await (await getStore()).deletePhoto(str(form, "id"));
  revalidatePath("/gallery");
  revalidatePath("/");
  revalidatePath("/admin/gallery");
}

/* ----------------------------- Site words --------------------------------- */

export async function saveContent(prev: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const values: Record<string, string> = {};
  const errors: Record<string, string> = {};
  for (const k of Object.keys(editableDefaults)) {
    const v = str(form, k).replace(/\r\n/g, "\n").trim().slice(0, 4000);
    if ((k === "instagramUrl" || k === "facebookUrl") && v && !/^https:\/\/[^\s]+$/.test(v)) errors[k] = "Please use a full link starting with https://";
    if (k === "contactEmail" && v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) errors[k] = "Please check this email address.";
    values[k] = v;
  }
  if (Object.keys(errors).length) return { status: "error", version: prev.version + 1, message: "Please check the highlighted fields.", errors, values };
  await (await getStore()).setContent(values);
  revalidatePath("/", "layout");
  return { status: "success", version: prev.version + 1, message: "Saved. Your changes are live on the website." };
}
