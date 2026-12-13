"use server";

import { revalidatePath } from "next/cache";
import { config } from "@/lib/config";
import { getStore } from "@/lib/data/store";
import { organizerNotice, rsvpEmail, sendEmail, welcomeEmail, type EmailOutcome } from "@/lib/email";
import { checkSpam, rateLimited } from "@/lib/security";
import { contactSchema, flattenErrors, joinSchema, rsvpSchema, type FieldErrors } from "@/lib/validation";
import { CONTACT_PREFS, INTERESTS, PLAYER_EXPERIENCE } from "@/lib/types";

export type FormState<T = Record<string, unknown>> = {
  status: "idle" | "error" | "success";
  message?: string;
  errors?: FieldErrors;
  values?: Record<string, string | string[]>;
  data?: T;
  version: number;
};

const str = (f: FormData, k: string) => String(f.get(k) ?? "");
const echo = (f: FormData, keys: string[], multi: string[] = []) => {
  const v: Record<string, string | string[]> = {};
  for (const k of keys) v[k] = str(f, k);
  for (const k of multi) v[k] = f.getAll(k).map(String);
  return v;
};
const fail = <T,>(prev: FormState<T>, message: string, extra: Partial<FormState<T>> = {}): FormState<T> => ({
  status: "error", message, version: prev.version + 1, ...extra,
});

/* ------------------------------ Join the Club ----------------------------- */

export type JoinData = { firstName: string; isNew: boolean; email: EmailOutcome };

export async function joinClub(prev: FormState<JoinData>, form: FormData): Promise<FormState<JoinData>> {
  const values = echo(form, ["firstName", "lastName", "email", "phone", "experience", "note"], ["interests", "contactPrefs"]);
  const spam = checkSpam(form);
  if (!spam.ok) {
    if (spam.silent) return { status: "success", version: prev.version + 1, data: { firstName: "friend", isNew: true, email: "not-configured" } };
    return fail(prev, spam.message, { values });
  }
  if (await rateLimited("join", 6, 10 * 60_000)) return fail(prev, "We've received several sign-ups from this device. Please try again in a few minutes.", { values });

  const parsed = joinSchema.safeParse({
    ...values,
    interests: (values.interests as string[]).filter((i) => i in INTERESTS),
    contactPrefs: (values.contactPrefs as string[]).filter((p) => p in CONTACT_PREFS),
    experience: values.experience,
    consent: form.get("consent") === "on",
  });
  if (!parsed.success) return fail(prev, "Please check the highlighted fields.", { errors: flattenErrors(parsed.error), values });

  try {
    const store = await getStore();
    const { member, isNew } = await store.upsertMember({ ...parsed.data, consent: true });
    const welcome = welcomeEmail(member.firstName);
    const outcome = isNew ? await sendEmail({ to: member.email, ...welcome }) : "not-configured";
    if (isNew && config.email.organizerInbox) {
      await sendEmail({
        to: config.email.organizerInbox,
        ...organizerNotice("New club sign-up", [
          ["Name", `${member.firstName} ${member.lastName}`],
          ["Email", member.email],
          ["Phone", member.phone || "-"],
          ["Experience", PLAYER_EXPERIENCE[member.experience]],
          ["Interests", member.interests.map((i) => INTERESTS[i]).join(", ") || "-"],
          ["Note", member.note || "-"],
        ]),
      });
    }
    revalidatePath("/admin/members");
    return { status: "success", version: prev.version + 1, data: { firstName: member.firstName, isNew, email: outcome } };
  } catch (err) {
    console.error("joinClub failed", err);
    return fail(prev, "Something went wrong on our side and your details were not saved. Please try again in a moment.", { values });
  }
}

/* --------------------------------- Contact -------------------------------- */

export async function sendContact(prev: FormState, form: FormData): Promise<FormState> {
  const values = echo(form, ["name", "email", "message"]);
  const spam = checkSpam(form);
  if (!spam.ok) return spam.silent ? { status: "success", version: prev.version + 1 } : fail(prev, spam.message, { values });
  if (await rateLimited("contact", 5, 10 * 60_000)) return fail(prev, "Please wait a few minutes before sending another message.", { values });

  const parsed = contactSchema.safeParse(values);
  if (!parsed.success) return fail(prev, "Please check the highlighted fields.", { errors: flattenErrors(parsed.error), values });
  try {
    const store = await getStore();
    const msg = await store.createMessage(parsed.data);
    if (config.email.organizerInbox) {
      await sendEmail({
        to: config.email.organizerInbox,
        replyTo: msg.email,
        ...organizerNotice(`New message from ${msg.name}`, [["From", `${msg.name} <${msg.email}>`], ["Message", msg.message]]),
      });
    }
    revalidatePath("/admin/messages");
    return { status: "success", version: prev.version + 1 };
  } catch (err) {
    console.error("sendContact failed", err);
    return fail(prev, "Something went wrong on our side and your message was not saved. Please try again in a moment.", { values });
  }
}

/* ---------------------------------- RSVP ---------------------------------- */

export type RsvpData = {
  result: "confirmed" | "waitlisted" | "duplicate";
  firstName: string;
  token: string;
  duplicateStatus?: "confirmed" | "waitlisted";
  email: EmailOutcome;
};

export async function rsvp(prev: FormState<RsvpData>, form: FormData): Promise<FormState<RsvpData>> {
  const values = echo(form, ["eventId", "firstName", "lastName", "email", "phone", "experience", "note"]);
  const spam = checkSpam(form, 2000);
  if (!spam.ok) return spam.silent ? fail(prev, "Something went wrong. Please try again.") : fail(prev, spam.message, { values });
  if (await rateLimited("rsvp", 8, 10 * 60_000)) return fail(prev, "We've received several RSVPs from this device. Please try again in a few minutes.", { values });

  const parsed = rsvpSchema.safeParse(values);
  if (!parsed.success) return fail(prev, "Please check the highlighted fields.", { errors: flattenErrors(parsed.error), values });

  try {
    const store = await getStore();
    const event = await store.getEvent(parsed.data.eventId);
    if (!event) return fail(prev, "We couldn't find that event.");
    const { eventId, ...input } = parsed.data;
    const res = await store.register(eventId, input);

    if (!("registration" in res)) {
      return res.result === "full"
        ? fail(prev, "So sorry! The last seat was just taken and this event has no waitlist.", { values })
        : fail(prev, "RSVPs for this event are closed.", { values });
    }

    revalidatePath(`/events/${event.slug}`);
    revalidatePath("/");
    if (res.result === "duplicate") {
      return {
        status: "success", version: prev.version + 1,
        data: {
          result: "duplicate", firstName: res.registration.firstName, token: "",
          duplicateStatus: res.registration.status === "waitlisted" ? "waitlisted" : "confirmed", email: "not-configured",
        },
      };
    }
    const mail = rsvpEmail(res.result, event, res.registration);
    const outcome = await sendEmail({ to: res.registration.email, ...mail });
    return {
      status: "success", version: prev.version + 1,
      data: { result: res.result, firstName: res.registration.firstName, token: res.registration.token, email: outcome },
    };
  } catch (err) {
    console.error("rsvp failed", err);
    return fail(prev, "Something went wrong on our side and your RSVP was not saved. Please try again in a moment.", { values });
  }
}

/** Resend the reservation link to an address that already has an RSVP. */
export async function resendRsvpLink(prev: FormState, form: FormData): Promise<FormState> {
  if (await rateLimited("resend", 4, 10 * 60_000)) return fail(prev, "Please wait a few minutes and try again.");
  const eventId = str(form, "eventId");
  const email = str(form, "email").trim().toLowerCase();
  const store = await getStore();
  const event = await store.getEvent(eventId);
  if (event && email) {
    const reg = (await store.listRegistrations(eventId)).find((r) => r.email === email && r.status !== "cancelled");
    if (reg) {
      const outcome = await sendEmail({ to: reg.email, ...rsvpEmail(reg.status === "waitlisted" ? "waitlisted" : "confirmed", event, reg) });
      if (outcome !== "sent") return fail(prev, "We couldn't send email right now. Please use the contact page and we'll help.");
    }
  }
  // Same answer either way, so this can't be used to check who's attending.
  return { status: "success", version: prev.version + 1, message: "If that address has a reservation, we've emailed its link." };
}

export async function cancelRsvp(token: string): Promise<{ ok: boolean; message: string; email?: EmailOutcome }> {
  if (!/^[a-f0-9]{48}$/.test(token)) return { ok: false, message: "That link isn't valid." };
  try {
    const store = await getStore();
    const res = await store.cancelByToken(token);
    if (!("registration" in res)) {
      return res.result === "not-found"
        ? { ok: false, message: "We couldn't find that reservation." }
        : { ok: true, message: "This reservation was already cancelled." };
    }
    const event = await store.getEvent(res.registration.eventId);
    let outcome: EmailOutcome = "not-configured";
    if (event) {
      outcome = await sendEmail({ to: res.registration.email, ...rsvpEmail("cancelled", event, res.registration) });
      for (const p of res.promoted) await sendEmail({ to: p.email, ...rsvpEmail("promoted", event, p) });
      revalidatePath(`/events/${event.slug}`);
    }
    revalidatePath(`/rsvp/${token}`);
    return { ok: true, message: "Your reservation has been cancelled.", email: outcome };
  } catch (err) {
    console.error("cancelRsvp failed", err);
    return { ok: false, message: "Something went wrong and your reservation was not cancelled. Please try again." };
  }
}
