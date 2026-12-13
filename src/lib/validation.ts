import { z } from "zod";
import { CONTACT_PREFS, EVENT_TYPES, EXPERIENCE_LEVELS, INTERESTS, PLAYER_EXPERIENCE } from "@/lib/types";

const name = (label: string) =>
  z.string().trim().min(1, `Please enter your ${label}.`).max(60, `Please keep your ${label} under 60 characters.`);
const email = z.string().trim().toLowerCase().min(1, "Please enter your email address.").max(200).email("Please check your email address. It doesn't look quite right.");
const phone = z
  .string()
  .trim()
  .max(30)
  .refine((v) => v === "" || /^[+()\d\s.-]{7,}$/.test(v), "Please check your phone number, or leave it blank.");
const keys = <T extends Record<string, string>>(o: T) => Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];

export const joinSchema = z
  .object({
    firstName: name("first name"),
    lastName: name("last name"),
    email,
    phone,
    experience: z.enum(keys(PLAYER_EXPERIENCE), { message: "Please choose your Mahjong experience." }),
    interests: z.array(z.enum(keys(INTERESTS))).default([]),
    contactPrefs: z.array(z.enum(keys(CONTACT_PREFS))).min(1, "Please choose at least one way to hear from us."),
    consent: z.literal(true, { message: "Please confirm we may contact you about club news." }),
    note: z.string().trim().max(1000).default(""),
  })
  .refine((v) => !v.contactPrefs.includes("text") || v.phone !== "", {
    path: ["phone"],
    message: "Please add a phone number so we can text you, or untick text messages.",
  });

export const rsvpSchema = z.object({
  eventId: z.string().min(1),
  firstName: name("first name"),
  lastName: name("last name"),
  email,
  phone,
  experience: z.union([z.enum(keys(PLAYER_EXPERIENCE)), z.literal("")]).default(""),
  note: z.string().trim().max(500, "Please keep your note under 500 characters.").default(""),
});

export const contactSchema = z.object({
  name: z.string().trim().min(1, "Please enter your name.").max(100),
  email,
  message: z.string().trim().min(5, "Please write a short message.").max(3000, "Please keep your message under 3,000 characters."),
});

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Please choose a date.");
const time = z.string().regex(/^\d{2}:\d{2}$/, "Please choose a time.");

export const eventSchema = z
  .object({
    title: z.string().trim().min(3, "Please give the event a title.").max(140),
    eventType: z.enum(keys(EVENT_TYPES)),
    description: z.string().trim().max(3000).default(""),
    whatToBring: z.string().trim().max(500).default(""),
    date,
    startTime: time,
    endTime: time,
    rsvpDeadlineDate: z.union([date, z.literal("")]).default(""),
    rsvpDeadlineTime: z.union([time, z.literal("")]).default(""),
    imageUrl: z.union([z.string().trim().url("Please enter a full image link starting with https://"), z.literal("")]).default(""),
    experienceLevel: z.enum(keys(EXPERIENCE_LEVELS)),
    capacity: z.coerce.number({ message: "Please enter how many seats." }).int("Whole numbers only, please.").min(1, "At least one seat, please.").max(500),
    price: z.string().trim().max(120).default(""),
    seatPrice: z
      .string()
      .trim()
      .default("")
      .refine((v) => v === "" || /^\$?\d{1,4}(\.\d{1,2})?$/.test(v), "Please enter an amount like 15 or 12.50, or leave it blank for free.")
      .refine((v) => v === "" || Number(v.replace(/^\$/, "")) === 0 || (Number(v.replace(/^\$/, "")) >= 0.5 && Number(v.replace(/^\$/, "")) <= 1000), "Online payments must be between $0.50 and $1,000."),
    refundOnCancel: z.boolean(),
    publicLocation: z.string().trim().max(200).default(""),
    privateLocation: z.string().trim().max(400).default(""),
    shareLocationOnConfirm: z.boolean(),
    waitlistEnabled: z.boolean(),
    status: z.enum(["draft", "published", "cancelled"]),
  })
  .refine((v) => v.endTime > v.startTime, { path: ["endTime"], message: "The end time should be after the start time." });

export type FieldErrors = Record<string, string>;

export function flattenErrors(err: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of err.issues) {
    const k = String(issue.path[0] ?? "form");
    if (!out[k]) out[k] = issue.message;
  }
  return out;
}
