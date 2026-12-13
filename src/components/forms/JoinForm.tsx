"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { joinClub, type FormState, type JoinData } from "@/app/actions";
import { Flower } from "@/components/brand/Botanicals";
import { Heart } from "@/components/brand/Ornaments";
import { CONTACT_PREFS, INTERESTS, PLAYER_EXPERIENCE } from "@/lib/types";
import { ChoiceGroup, EmailNote, FormAlert, SpamGuards, SubmitButton, TextArea, TextField } from "./Fields";

const initial: FormState<JoinData> = { status: "idle", version: 0 };

export function JoinForm({ compact = false }: { compact?: boolean }) {
  const [state, action] = useActionState(joinClub, initial);
  const doneRef = useRef<HTMLDivElement>(null);
  const v = state.values ?? {};
  const e = state.errors ?? {};

  useEffect(() => {
    if (state.status === "success") doneRef.current?.focus();
    if (state.status === "error") document.querySelector<HTMLElement>("[aria-invalid='true'], [role='alert']")?.focus();
  }, [state]);

  if (state.status === "success" && state.data) {
    const d = state.data;
    return (
      <div ref={doneRef} tabIndex={-1} className="py-6 text-center outline-none" aria-live="polite">
        <Flower className="mx-auto h-14 w-14" />
        <p className="script mt-3 text-[3.2rem] leading-none text-navy">Welcome, {d.firstName}!</p>
        <p className="mt-4 font-[family-name:var(--font-display)] text-2xl italic text-navy">
          {d.isNew ? "Your seat at our table is saved." : "We've updated your details."}
        </p>
        <div className="mx-auto mt-4 flex items-center justify-center gap-3" aria-hidden="true">
          <span className="h-px w-12 bg-champagne" />
          <Heart className="h-3 w-3" />
          <span className="h-px w-12 bg-champagne" />
        </div>
        <p className="mx-auto mt-5 max-w-sm text-navy-soft">
          You&rsquo;ll be among the first to hear about upcoming socials, special gatherings and opportunities to play.
        </p>
        {d.isNew && <div className="mx-auto mt-4 max-w-sm"><EmailNote outcome={d.email} what="a welcome note" /></div>}
        <Link href="/events" className="btn btn-secondary mt-8">See upcoming events</Link>
      </div>
    );
  }

  return (
    <form key={state.version} action={action} noValidate className="relative space-y-6" aria-describedby="join-required">
      <SpamGuards />
      <p id="join-required" className="text-sm text-navy-soft">
        Fields marked <span className="text-antique">*</span> are required.
      </p>
      <FormAlert message={state.status === "error" ? state.message : undefined} />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField name="firstName" label="First name" required autoComplete="given-name" defaultValue={v.firstName as string} error={e.firstName} />
        <TextField name="lastName" label="Last name" required autoComplete="family-name" defaultValue={v.lastName as string} error={e.lastName} />
        <TextField name="email" label="Email address" type="email" required autoComplete="email" inputMode="email" defaultValue={v.email as string} error={e.email} />
        <TextField name="phone" label="Phone number" type="tel" autoComplete="tel" inputMode="tel" defaultValue={v.phone as string} error={e.phone} hint="Only needed if you'd like text messages." />
      </div>
      <ChoiceGroup name="experience" type="radio" label="Your Mahjong experience" required options={PLAYER_EXPERIENCE} defaultValue={v.experience as string} error={e.experience} />
      <ChoiceGroup name="interests" type="checkbox" label="What interests you?" options={INTERESTS} defaultValue={v.interests as string[]} error={e.interests} />
      <ChoiceGroup name="contactPrefs" type="checkbox" label="How should we reach you?" required options={CONTACT_PREFS} defaultValue={(v.contactPrefs as string[]) ?? ["email"]} error={e.contactPrefs} />
      {!compact && <TextArea name="note" label="Anything you'd like us to know?" rows={3} maxLength={1000} defaultValue={v.note as string} error={e.note} />}
      <div>
        <label className="choice !items-start">
          <input type="checkbox" name="consent" required aria-invalid={e.consent ? true : undefined} aria-describedby={e.consent ? "consent-error" : undefined} />
          <span className="text-[0.92rem] text-ink">
            Yes, Mahjletov may contact me about club news and events by the methods I chose above. I can ask to be removed at any time.{" "}
            <Link href="/privacy" className="text-navy underline decoration-champagne underline-offset-4">Privacy</Link>
          </span>
        </label>
        {e.consent && <p id="consent-error" className="field-error" role="alert">{e.consent}</p>}
      </div>
      <SubmitButton pendingText="Saving your seat…">Join the Club</SubmitButton>
    </form>
  );
}
