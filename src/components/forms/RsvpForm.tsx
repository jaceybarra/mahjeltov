"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { resendRsvpLink, rsvp, type FormState, type RsvpData } from "@/app/actions";
import { CornerFloral } from "@/components/brand/Botanicals";
import { Heart } from "@/components/brand/Ornaments";
import { ChevronIcon } from "@/components/brand/Icons";
import { PLAYER_EXPERIENCE } from "@/lib/types";
import { EmailNote, FormAlert, SpamGuards, SubmitButton, TextArea, TextField } from "./Fields";

const initial: FormState<RsvpData> = { status: "idle", version: 0 };

export function RsvpForm({ eventId, eventTitle, waitlist, dateLine, seatPrice }: { eventId: string; eventTitle: string; waitlist: boolean; dateLine: string; seatPrice?: string }) {
  const [state, action] = useActionState(rsvp, initial);
  const doneRef = useRef<HTMLDivElement>(null);
  const v = (state.values ?? {}) as Record<string, string>;
  const e = state.errors ?? {};

  useEffect(() => {
    if (state.status === "success") doneRef.current?.focus();
    if (state.status === "error") document.querySelector<HTMLElement>("#rsvp [aria-invalid='true'], #rsvp [role='alert']")?.focus();
  }, [state]);

  if (state.status === "success" && state.data) {
    const d = state.data;
    if (d.result === "duplicate") return <AlreadyRegistered eventId={eventId} status={d.duplicateStatus!} firstName={d.firstName} />;
    const confirmed = d.result === "confirmed";
    return (
      <div ref={doneRef} tabIndex={-1} aria-live="polite" className="frame-double relative px-6 py-12 text-center outline-none sm:px-10">
        <CornerFloral className="pointer-events-none absolute -left-3 -top-3 h-24 w-24" />
        <CornerFloral className="pointer-events-none absolute -bottom-3 -right-3 h-24 w-24 rotate-180" />
        <p className="eyebrow text-antique">{confirmed ? "Your seat is saved" : "You're on the waitlist"}</p>
        <p className="script mt-3 text-[3.2rem] leading-none text-navy">{confirmed ? `See you soon, ${d.firstName}!` : `Thank you, ${d.firstName}!`}</p>
        <p className="mt-4 font-[family-name:var(--font-display)] text-2xl uppercase tracking-[0.06em] text-navy">{eventTitle}</p>
        <p className="mt-1 text-navy-soft">{dateLine}</p>
        <div className="mt-5 flex items-center justify-center gap-3" aria-hidden="true">
          <span className="h-px w-12 bg-champagne" /><Heart className="h-3 w-3" /><span className="h-px w-12 bg-champagne" />
        </div>
        <p className="mx-auto mt-5 max-w-md text-navy-soft">
          {confirmed
            ? "Your reservation is confirmed. Your personal reservation page has the details, a calendar invitation and a way to cancel if plans change."
            : "Every seat is taken right now. If one opens, you'll be moved in automatically in the order people joined."}
        </p>
        <div className="mx-auto mt-4 max-w-md"><EmailNote outcome={d.email} what="your reservation link" /></div>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href={`/rsvp/${d.token}`} className="btn btn-primary">View my reservation</Link>
          <a href={`/api/rsvp/${d.token}/ics`} className="btn btn-secondary">Add to calendar</a>
        </div>
        <p className="mt-5 text-xs text-navy-soft">Bookmark your reservation page. It&rsquo;s your personal link for changes.</p>
      </div>
    );
  }

  return (
    <form key={state.version} action={action} noValidate className="relative space-y-5">
      <SpamGuards />
      <input type="hidden" name="eventId" value={eventId} />
      <FormAlert message={state.status === "error" ? state.message : undefined} />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField name="firstName" label="First name" required autoComplete="given-name" defaultValue={v.firstName} error={e.firstName} />
        <TextField name="lastName" label="Last name" required autoComplete="family-name" defaultValue={v.lastName} error={e.lastName} />
      </div>
      <TextField name="email" label="Email address" type="email" required autoComplete="email" inputMode="email" defaultValue={v.email} error={e.email} hint="Your confirmation and reservation link are sent here." />
      <TextField name="phone" label="Phone number" type="tel" autoComplete="tel" inputMode="tel" defaultValue={v.phone} error={e.phone} hint="In case the host needs to reach you on the day." />
      <div>
        <label htmlFor="rsvp-exp" className="field-label">Your Mahjong experience <span className="ml-1 font-normal normal-case tracking-normal text-navy-soft">(optional)</span></label>
        <div className="relative">
          <select id="rsvp-exp" name="experience" defaultValue={v.experience ?? ""} className="field-input appearance-none pr-10">
            <option value="">Choose one</option>
            {Object.entries(PLAYER_EXPERIENCE).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
          </select>
          <ChevronIcon className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 rotate-90 text-navy" />
        </div>
      </div>
      <TextArea name="note" label="A note for the host" rows={3} maxLength={500} defaultValue={v.note} error={e.note} placeholder="New to Mahjong, coming with a friend, dietary notes…" />
      {seatPrice && !waitlist && (
        <p className="border-y border-champagne/60 py-3 text-center text-sm text-navy-soft">
          Next, you&rsquo;ll pay <strong className="text-navy">{seatPrice}</strong> on Stripe&rsquo;s secure checkout page. Your seat is held for you while you pay.
        </p>
      )}
      {seatPrice && waitlist && (
        <p className="text-center text-sm text-navy-soft">Joining the waitlist is free. If a seat opens, we&rsquo;ll hold it for you and email a link to pay {seatPrice}.</p>
      )}
      <SubmitButton pendingText={waitlist ? "Adding you…" : seatPrice ? "Holding your seat…" : "Saving your seat…"} className="btn btn-primary w-full">
        {waitlist ? "Join the Waitlist" : seatPrice ? `Continue to Payment · ${seatPrice}` : "Reserve My Seat"}
      </SubmitButton>
      <p className="text-center text-xs text-navy-soft">
        One reservation per person. Your details are only shared with the host. <Link href="/privacy" className="underline decoration-champagne underline-offset-4">Privacy</Link>
      </p>
    </form>
  );
}

function AlreadyRegistered({ eventId, status, firstName }: { eventId: string; status: "confirmed" | "waitlisted" | "pending"; firstName: string }) {
  const [state, action] = useActionState(resendRsvpLink, { status: "idle", version: 0 } as FormState);
  return (
    <div className="frame-double px-6 py-10 text-center sm:px-10" aria-live="polite">
      <p className="script text-[2.8rem] leading-none text-navy">Welcome back, {firstName}!</p>
      <p className="mx-auto mt-4 max-w-md text-navy-soft">
        {status === "pending" ? (
          <>That email address already has a seat held for this event, waiting for payment. We can email you the link to finish paying.</>
        ) : (
          <>
            That email address is already {status === "confirmed" ? "on the guest list" : "on the waitlist"} for this event, so there&rsquo;s nothing more to do.
            Lost your reservation link? We can email it to you again.
          </>
        )}
      </p>
      {state.status === "success" ? (
        <p className="mt-6 text-navy">{state.message}</p>
      ) : (
        <form action={action} className="mx-auto mt-6 flex max-w-md flex-col gap-3 sm:flex-row sm:items-end">
          <input type="hidden" name="eventId" value={eventId} />
          <TextField name="email" label="Email address" type="email" required autoComplete="email" className="flex-1 text-left" />
          <SubmitButton pendingText="Sending…" className="btn btn-secondary">Email my link</SubmitButton>
        </form>
      )}
      {state.status === "error" && <div className="mt-4"><FormAlert message={state.message} /></div>}
    </div>
  );
}
