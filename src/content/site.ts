/**
 * ==========================================================================
 *  SITE CONTENT: the one place for words that describe the club.
 * ==========================================================================
 *
 *  Brand lines (name, tagline, motto) come straight from the branding board
 *  and are fixed here.
 *
 *  EDITABLE content can be changed by the organizer in the dashboard
 *  (Dashboard → Site words). The values below are the starting text used
 *  until she saves her own.
 *
 *  Anything marked `NEEDS CONFIRMATION` was deliberately left blank or
 *  generic: we do not invent the organizer's story, schedules, prices or
 *  policies. Blank values are simply hidden on the site.
 */

export const brand = {
  name: "Mahjletov",
  fullName: "Traverse Mountain Mahjong Club",
  location: "Traverse Mountain, Lehi, Utah",
  locality: "Lehi",
  region: "UT",
  tagline: "Good Fortune. Great Friends. Beautiful Tiles.",
  motto: "May the tiles be ever in your favor!",
  monthlyEvent: "Mahjletov Monthly Social",
  lines: {
    together: "Mahjong brings us together.",
    friendship: "Friendship is always a winning hand.",
    seat: "There's a seat for you at our table.",
    stay: "Come for the tiles. Stay for the friendships.",
    competition: "A little friendly competition. A lot of good company.",
    tradition: "Your next favorite tradition starts here.",
    vibes: "Same great vibes… for every game!",
  },
} as const;

export type ContentKey = keyof typeof editableDefaults;

/** Text the organizer can edit from the dashboard. */
export const editableDefaults = {
  heroIntro:
    "A local community built around friendship, laughter, and the joy of Mahjong in Traverse Mountain, Utah.",
  clubHeading: "More Than a Game",
  clubLead: "Some of the best friendships begin around a table.",
  clubBody:
    "Mahjletov brings neighbors together for beautiful tiles, good conversation, and a little friendly competition. Whether you're discovering Mahjong for the first time or have been playing for years, we'd love to welcome you to our table.",
  // NEEDS CONFIRMATION: the organizer's own story. Hidden until written.
  storyBody: "",
  // NEEDS CONFIRMATION: e.g. "Hosted by Linda" — hidden while blank.
  hostName: "",
  // NEEDS CONFIRMATION: which style the club plays (e.g. American / NMJL card).
  mahjongStyle: "",
  // NEEDS CONFIRMATION: public contact email (the contact form works without it).
  contactEmail: "",
  instagramUrl: "",
  facebookUrl: "",
  // Optional note shown on the Join page under the form.
  joinNote: "",
} as const;

export const editableFields: { key: ContentKey; label: string; help: string; multiline?: boolean }[] = [
  { key: "heroIntro", label: "Welcome sentence (top of home page)", help: "One or two sentences under the tagline.", multiline: true },
  { key: "clubHeading", label: "Club introduction heading", help: "Shown on the home page above your introduction." },
  { key: "clubLead", label: "Club introduction first line", help: "A short line shown in larger italic type." },
  { key: "clubBody", label: "Club introduction", help: "A short paragraph about the club.", multiline: true },
  { key: "storyBody", label: "Our story (Our Club page)", help: "How the club began, in your own words. Leave blank to hide. Use a blank line between paragraphs.", multiline: true },
  { key: "hostName", label: "Host name", help: "For example: Hosted by Linda. Leave blank to hide." },
  { key: "mahjongStyle", label: "Style of Mahjong you play", help: "For example: American Mahjong using the current National Mah Jongg League card. Shown on the Learn page. Leave blank to hide." },
  { key: "contactEmail", label: "Public contact email", help: "Optional. Leave blank to only show the contact form." },
  { key: "instagramUrl", label: "Instagram link", help: "Full link, starting with https://. Leave blank to hide." },
  { key: "facebookUrl", label: "Facebook link", help: "Full link, starting with https://. Leave blank to hide." },
  { key: "joinNote", label: "Note on the Join page", help: "Optional, e.g. how often you send updates.", multiline: true },
];

/**
 * The Learn page FAQ. Answers describe how this website works rather than
 * inventing club policies. Add confirmed policies here as they are decided.
 */
export const faqs: { q: string; a: string }[] = [
  {
    q: "I've never played. Can I still come?",
    a: "Absolutely. Look for gatherings marked “Beginner friendly” or “All levels welcome” on the events page. Each invitation says who it's best suited for, and you're always welcome to send a note with your RSVP letting us know you're new.",
  },
  {
    q: "Do I need my own Mahjong set?",
    a: "Each invitation lists anything you'll need to bring. If nothing is listed, just bring yourself.",
  },
  {
    q: "Is there a cost to attend?",
    a: "Any cost is listed on the event's invitation. Some gatherings ask for a seat payment, made by card on Stripe's secure checkout page when you reserve; whether you can get a refund if you cancel is shown on that event's page. If you don't see a price, there isn't one listed for that gathering.",
  },
  {
    q: "Where are gatherings held?",
    a: "Each invitation shows the general area, such as Traverse Mountain, Lehi. If a gathering is at a private home, the exact address is shared only with confirmed guests, in their confirmation.",
  },
  {
    q: "What if an event is full?",
    a: "Join the waitlist. If a seat opens, the next person on the list is emailed: for free gatherings they're moved in automatically, and for paid gatherings the seat is held for them for a day while they pay.",
  },
  {
    q: "How do I cancel my RSVP?",
    a: "Your confirmation includes a personal link to view or cancel your reservation. Cancelling frees your seat for someone on the waitlist.",
  },
  {
    q: "How will I hear about new events?",
    a: "Join the club with the form on our Join page. We'll let you know when new socials and gatherings are posted.",
  },
];
