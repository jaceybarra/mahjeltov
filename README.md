# Mahjletov: Traverse Mountain Mahjong Club website

*Good Fortune. Great Friends. Beautiful Tiles.*

The club's website: Home, Our Club, Events (RSVP, waitlist, optional seat payments), Learn, Gallery, Contact and Join, plus a private organizer dashboard.

Built with Next.js 16 (App Router), React 19, Tailwind CSS 4, Supabase (database, photo storage, organizer sign-in), Resend (email) and Stripe Checkout (seat payments).

> **Nothing has been deployed, and no paid service has been switched on.** Each service below stays off until its keys are added, and the site says so honestly. It never pretends an email was sent or a payment went through.

---

## 1. Run it on your computer

You need [Node.js 20+](https://nodejs.org).

```bash
npm install
```

```bash
npm run dev
```

Open <http://localhost:3000>. With no keys set, the site runs in **development mode**:

- Data is saved to `.data/dev-store.json` (delete the folder to start fresh).
- Three clearly labelled **sample events** are created: a monthly social, a small beginner class (for trying the waitlist), and a **paid** social (for trying seat payments).
- Organizer dashboard: <http://localhost:3000/admin>. Sign in with any email and the password `mahjletov` (or set `ADMIN_PASSWORD`).
- No emails are sent. The page tells the visitor that.

## 2. Environment variables

Copy `.env.example` to `.env.local` and fill in what you have. Every group is optional and switches its feature on.

| Variable | What it's for |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | The site's public address, e.g. `https://www.mahjletov.com`. Used in emails and payment links. |
| `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | The real database. The service-role key is secret and is only ever used on the server. |
| `ADMIN_EMAILS` | Comma-separated emails allowed into the dashboard (each must also be a Supabase Auth user). |
| `SESSION_SECRET` | Long random string that signs the organizer's sign-in cookie. **Required in production.** |
| `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO`, `ORGANIZER_EMAIL` | Email delivery and where organizer notices go. |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Seat payments. Both are needed; without them, paid events show "online payment isn't set up yet" and take no reservations. |
| `CRON_SECRET` | Protects the daily seat-hold cleanup job. |

## 3. Database (Supabase)

1. Create a project at [supabase.com](https://supabase.com) (the free plan is enough to start).
2. In **SQL Editor**, run `supabase/migrations/0001_init.sql`, then `supabase/migrations/0002_payments.sql`.
3. In **Authentication → Users**, add the organizer (email and password). Put that email in `ADMIN_EMAILS`.
4. From **Project Settings → API**, copy the Project URL and the `service_role` key into the environment variables.

Security model: every table has Row Level Security switched on with **no public policies**, so the public key can read nothing. The website reads and writes only from the server. Private addresses and guest details never reach a visitor's browser. Seat counting, RSVPs, cancellations and payments run inside database functions that lock the event row, so two people can't take the last seat.

## 4. Email (Resend)

1. Create an account at [resend.com](https://resend.com) and verify your domain.
2. Set `RESEND_API_KEY`, `EMAIL_FROM` (an address on that domain), and optionally `EMAIL_REPLY_TO` and `ORGANIZER_EMAIL`.

## 5. Seat payments (Stripe)

### How it works

1. A guest RSVPs to an event that has a seat price. Their seat is **held for 35 minutes** and they're sent to **Stripe's own secure checkout page**. Card details never touch this website.
2. When Stripe confirms the payment, the seat is confirmed and the guest gets their confirmation, with the address if you share it. Payment is confirmed by a signed message from Stripe (the webhook), and also by asking Stripe directly when the guest returns. Returning to the page alone never confirms a seat.
3. If they don't pay in time, the seat goes back. If someone is on the waitlist, the next person gets the seat **held for a day** (or until the event starts) and is emailed a payment link.
4. If money ever arrives after a seat was given away, it's refunded automatically and you're emailed.
5. **Refunds** are your choice, per event. With "Refund automatically when a paid guest cancels" on, a guest who cancels before the RSVP deadline (or the start time, if there's no deadline) is refunded straight away. Otherwise you're emailed and can refund from the guest list with one click. Cancelling an event offers "Refund everyone who paid".

### Set it up (test mode first)

1. Create a Stripe account at [stripe.com](https://stripe.com). Stay in **Test mode** (the toggle in the dashboard).
2. **Developers → API keys**: copy the *Secret key* (`sk_test_…`) into `STRIPE_SECRET_KEY`.
3. **Developers → Webhooks → Add endpoint**:
   - URL: `https://YOUR-SITE/api/stripe/webhook`
   - Events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.expired`
   - Copy the endpoint's *Signing secret* (`whsec_…`) into `STRIPE_WEBHOOK_SECRET`.
4. In **Settings → Payment methods**, keep cards and wallets (Apple Pay, Google Pay). Bank-transfer methods that take days to clear are better left off, because a seat hold only lasts 35 minutes.
5. Set a price on an event and pay with Stripe's test card `4242 4242 4242 4242` (any future date, any CVC).
6. When you're happy, complete Stripe's account activation, switch to **live** keys, create the same webhook in live mode, and replace both values.

To test webhooks on your own computer, use the [Stripe CLI](https://docs.stripe.com/stripe-cli): `stripe listen --forward-to localhost:3000/api/stripe/webhook` prints a `whsec_…` to use locally.

## 6. Deploying (when you're ready)

[Vercel](https://vercel.com) is the simplest home for a Next.js site:

1. Import this GitHub repository into Vercel.
2. Add the environment variables (Production), including `SESSION_SECRET` and `CRON_SECRET`.
3. Deploy, then add your domain under **Settings → Domains**.
4. `vercel.json` schedules a daily clean-up of lapsed seat holds. Holds are also released whenever an event page is viewed or someone RSVPs, so the daily job is just a safety net.

## 7. Running costs (estimates; check each provider's pricing page)

| Service | Likely cost |
|---|---|
| Vercel | Hobby plan is free but intended for **non-commercial** use. Because the site now takes payments, check whether Vercel's terms require the Pro plan (about $20/month). |
| Supabase | Free plan to start. Free projects pause after about a week with no activity. The Pro plan (about $25/month) avoids that. |
| Resend | Free tier covers a small club's volume (a few thousand emails a month). |
| Stripe | No monthly fee. About **2.9% + 30¢ per card payment** in the US, taken from each payment. On a $15 seat that's about 74¢. Stripe doesn't return its fee when you refund. |
| Domain | About $10–20 a year. |

## 8. Questions for the organizer

These are left as placeholders or neutral wording rather than made up:

- **Refund policy** for paid seats (the per-event switch defaults to "refund automatically until the RSVP deadline").
- **Seat prices** (the $15 sample price is only an example).
- The club's story and the organizer's name/photo (Our Club page).
- Which Mahjong style the club plays, and what's offered (lessons, open play).
- Public contact email and social links (editable in **Dashboard → Site words**).
- A vector (SVG/PDF) version of the logo, if one exists.

## 9. What's been tested, and what hasn't

**Tested here:**

- Every public page at phone, tablet and desktop widths.
- The RSVP, waitlist and cancel flows.
- Addresses kept off public pages.
- The full seat-payment flow against a **local stand-in for Stripe's API**, including:
  - paying, and confirming on return when the webhook is missed;
  - abandoning and resuming checkout (the same Stripe session is reused);
  - duplicate RSVPs;
  - cancelling with an automatic refund;
  - a hold expiring, with the seat offered to the waitlist and then paid;
  - a late payment being refunded;
  - forged or unsigned webhooks being rejected;
  - the organizer's offer-seat, refund, CSV export and cancel-with-refunds controls.
- Both database migrations, run against PostgreSQL 16 with the same scenarios: no overbooking, no duplicates, idempotent payment records, hold expiry, and public access denied.

**Not tested (needs your accounts):**

- Real Stripe. The testing environment couldn't reach api.stripe.com, so do a test-mode run (section 5) before taking real money.
- A real Supabase project.
- Real email delivery through Resend.
- The Vercel deployment and its daily job.
