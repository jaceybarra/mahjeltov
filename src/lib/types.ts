export const EVENT_TYPES = {
  "monthly-social": "Monthly Social",
  "learn-to-play": "Learn to Play",
  "open-play": "Open Play",
  special: "Special Gathering",
} as const;
export type EventType = keyof typeof EVENT_TYPES;

export const EXPERIENCE_LEVELS = {
  all: "All levels welcome",
  beginner: "Beginner friendly",
  intermediate: "Intermediate",
  experienced: "Experienced players",
} as const;
export type EventLevel = keyof typeof EXPERIENCE_LEVELS;

export const PLAYER_EXPERIENCE = {
  never: "I've never played",
  beginner: "Beginner",
  intermediate: "Intermediate",
  experienced: "Experienced",
} as const;
export type PlayerExperience = keyof typeof PLAYER_EXPERIENCE;

export const INTERESTS = {
  socials: "Monthly socials",
  learning: "Learning to play",
  "open-play": "Open play",
  special: "Special gatherings",
  hosting: "Helping host a table",
} as const;
export type Interest = keyof typeof INTERESTS;

export const CONTACT_PREFS = { email: "Email", text: "Text message" } as const;
export type ContactPref = keyof typeof CONTACT_PREFS;

export type EventStatus = "draft" | "published" | "cancelled";

/** Full event record. Only ever handled on the server. */
export type ClubEvent = {
  id: string;
  slug: string;
  title: string;
  eventType: EventType;
  description: string;
  whatToBring: string;
  startsAt: string; // UTC ISO
  endsAt: string; // UTC ISO
  rsvpDeadline: string | null; // UTC ISO
  imageUrl: string | null;
  experienceLevel: EventLevel;
  capacity: number;
  price: string; // optional free-text cost note, e.g. "Bring a snack to share"; empty means not listed
  /** Seat price paid online through Stripe, in US cents. null means free to reserve. */
  seatPriceCents: number | null;
  /** Refund automatically when a paid guest cancels before the RSVP deadline. The organizer decides. */
  refundOnCancel: boolean;
  publicLocation: string; // general area only, e.g. "Traverse Mountain, Lehi"; never a street address
  privateLocation: string; // full address: NEVER sent to public pages
  shareLocationOnConfirm: boolean;
  waitlistEnabled: boolean;
  status: EventStatus;
  isSample: boolean;
  createdAt: string;
  updatedAt: string;
};

export type RegistrationState = "open" | "waitlist" | "full" | "closed" | "past" | "cancelled";

/** What public pages receive: the private address is removed. */
export type PublicEvent = Omit<ClubEvent, "privateLocation"> & {
  seatsTaken: number;
  seatsLeft: number;
  waitlistCount: number;
  registrationState: RegistrationState;
};

/**
 * pending_payment: a seat is held while the guest pays (holdExpiresAt).
 * expired: the hold ran out before payment arrived; the seat went back.
 */
export type RegistrationStatus = "confirmed" | "waitlisted" | "cancelled" | "pending_payment" | "expired";
export type PaymentStatus = "none" | "pending" | "paid" | "refunded";

export type Registration = {
  id: string;
  eventId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  experience: PlayerExperience | "";
  note: string;
  status: RegistrationStatus;
  token: string;
  paymentStatus: PaymentStatus;
  amountCents: number | null;
  stripeSessionId: string | null;
  stripePaymentIntent: string | null;
  holdExpiresAt: string | null;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Member = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  experience: PlayerExperience;
  interests: Interest[];
  contactPrefs: ContactPref[];
  consent: boolean;
  note: string;
  createdAt: string;
  updatedAt: string;
};

export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  message: string;
  handled: boolean;
  createdAt: string;
};

export type GalleryPhoto = {
  id: string;
  url: string;
  storagePath: string;
  alt: string;
  caption: string;
  sortOrder: number;
  createdAt: string;
};
