"use client";

import { useActionState, useEffect } from "react";
import { createEvent, updateEvent } from "@/app/admin/actions";
import type { FormState } from "@/app/actions";
import { FormAlert, SubmitButton, TextArea, TextField } from "@/components/forms/Fields";
import { EVENT_TYPES, EXPERIENCE_LEVELS } from "@/lib/types";

export type EventFormValues = Record<string, string>;

function Select({ name, label, options, defaultValue, hint }: { name: string; label: string; options: Record<string, string>; defaultValue?: string; hint?: string }) {
  return (
    <div>
      <label htmlFor={`f-${name}`} className="field-label">{label}</label>
      <select id={`f-${name}`} name={name} defaultValue={defaultValue} className="field-input" aria-describedby={hint ? `f-${name}-hint` : undefined}>
        {Object.entries(options).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
      </select>
      {hint && <p id={`f-${name}-hint`} className="field-hint">{hint}</p>}
    </div>
  );
}

function Toggle({ name, label, hint, defaultChecked }: { name: string; label: string; hint: string; defaultChecked: boolean }) {
  return (
    <label className="choice">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} />
      <span>
        <span className="block font-medium text-ink">{label}</span>
        <span className="block text-sm text-navy-soft">{hint}</span>
      </span>
    </label>
  );
}

function Fieldset({ legend, children }: { legend: string; children: React.ReactNode }) {
  return (
    <fieldset className="border border-champagne/70 bg-paper p-5 sm:p-7">
      <legend className="bg-paper px-2 font-sans text-[0.8rem] font-semibold tracking-[0.2em] uppercase text-navy">{legend}</legend>
      <div className="space-y-5">{children}</div>
    </fieldset>
  );
}

export function EventForm({ mode, initial, paymentsReady }: { mode: "create" | "edit"; initial: EventFormValues; paymentsReady: boolean }) {
  const [state, action] = useActionState(mode === "create" ? createEvent : updateEvent, { status: "idle", version: 0 } as FormState);
  const v = { ...initial, ...((state.values as EventFormValues) ?? {}) };
  const e = state.errors ?? {};
  const checked = (k: string) => v[k] === "on";

  useEffect(() => {
    if (state.status !== "idle") window.scrollTo({ top: 0, behavior: "smooth" });
  }, [state]);

  return (
    <form key={state.version} action={action} noValidate className="space-y-8">
      {mode === "edit" && <input type="hidden" name="id" value={initial.id} />}
      {state.status === "success" && <div role="status" className="border-l-2 border-sage bg-sage/10 px-4 py-3 text-sage-deep">{state.message}</div>}
      <FormAlert message={state.status === "error" ? state.message : undefined} />

      <Fieldset legend="The basics">
        <TextField name="title" label="Event name" required defaultValue={v.title} error={e.title} hint='For example: "Mahjletov Monthly Social: February"' />
        <div className="grid gap-5 sm:grid-cols-2">
          <Select name="eventType" label="Kind of event" options={EVENT_TYPES} defaultValue={v.eventType} />
          <Select name="experienceLevel" label="Who it's for" options={EXPERIENCE_LEVELS} defaultValue={v.experienceLevel} />
        </div>
        <TextArea name="description" label="Description" rows={4} maxLength={3000} defaultValue={v.description} error={e.description} hint="A few warm sentences about the gathering. Shown on the invitation." />
        <TextArea name="whatToBring" label="What to bring" rows={2} maxLength={500} defaultValue={v.whatToBring} error={e.whatToBring} hint="Optional, e.g. your Mahjong card, a snack to share." />
      </Fieldset>

      <Fieldset legend="Date & time (Utah time)">
        <div className="grid gap-5 sm:grid-cols-3">
          <TextField name="date" label="Date" type="date" required defaultValue={v.date} error={e.date} />
          <TextField name="startTime" label="Starts" type="time" required defaultValue={v.startTime} error={e.startTime} />
          <TextField name="endTime" label="Ends" type="time" required defaultValue={v.endTime} error={e.endTime} />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField name="rsvpDeadlineDate" label="RSVP by (date)" type="date" defaultValue={v.rsvpDeadlineDate} error={e.rsvpDeadlineDate} hint="Leave blank to accept RSVPs until the event starts." />
          <TextField name="rsvpDeadlineTime" label="RSVP by (time)" type="time" defaultValue={v.rsvpDeadlineTime} error={e.rsvpDeadlineTime} hint="Defaults to 11:59 PM." />
        </div>
      </Fieldset>

      <Fieldset legend="Seats">
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField name="capacity" label="Number of seats" type="number" inputMode="numeric" required defaultValue={v.capacity} error={e.capacity} hint="Four players per table: 4 tables = 16 seats." />
          <TextField name="price" label="Cost note (optional)" defaultValue={v.price} error={e.price} hint='Shown on the invitation, e.g. "Includes dinner" or "$5 for the prize pot, paid at the door". Leave blank to hide.' />
        </div>
        <Toggle name="waitlistEnabled" label="Offer a waitlist when full" hint="When a seat opens, the next guest in line is emailed. Free events move them in automatically; paid events hold the seat for a day while they pay." defaultChecked={checked("waitlistEnabled")} />
      </Fieldset>

      <Fieldset legend="Seat payment (optional)">
        {!paymentsReady && (
          <p className="border-l-2 border-antique bg-champagne/10 px-4 py-3 text-sm text-ink">
            Online payments are switched off until Stripe is connected (see the setup guide). If you set a price now, the RSVP form will say payment isn&rsquo;t set up yet and won&rsquo;t take reservations.
          </p>
        )}
        <TextField
          name="seatPrice" label="Price per seat (US dollars)" inputMode="decimal" defaultValue={v.seatPrice} error={e.seatPrice}
          hint="Leave blank for a free event. With a price, guests pay by card on Stripe's secure page to reserve, and their seat is held for 35 minutes while they pay. Stripe's standard fee is taken from each payment."
        />
        <Toggle
          name="refundOnCancel" label="Refund automatically when a paid guest cancels"
          hint="Applies until the RSVP deadline (or the start time, if there's no deadline). Turn off to handle refunds yourself; you'll be emailed when a paid guest cancels."
          defaultChecked={checked("refundOnCancel")}
        />
      </Fieldset>

      <Fieldset legend="Location">
        <TextField name="publicLocation" label="General area (shown publicly)" defaultValue={v.publicLocation} error={e.publicLocation} hint='Just the neighborhood or city, e.g. "Traverse Mountain, Lehi". Never a street address: everyone can see this. The website always adds "Address sent once you register".' />
        <div className="border-l-2 border-antique bg-champagne/10 p-4">
          <TextArea name="privateLocation" label="Private address" rows={2} maxLength={400} defaultValue={v.privateLocation} error={e.privateLocation} hint="Never shown on the website. Shared only with confirmed guests, in their confirmation email and reservation page." />
        </div>
        <Toggle name="shareLocationOnConfirm" label="Share the private address with confirmed guests" hint="Turn off if you'd rather send the address yourself." defaultChecked={checked("shareLocationOnConfirm")} />
      </Fieldset>

      <Fieldset legend="Photo & visibility">
        <TextField name="imageUrl" label="Event photo link" type="url" defaultValue={v.imageUrl} error={e.imageUrl} hint="Optional. Paste the link of a photo (for example, one from your Gallery page)." />
        {v.status === "cancelled" ? (
          <input type="hidden" name="status" value="cancelled" />
        ) : (
          <div role="radiogroup" aria-label="Visibility" className="grid gap-2 sm:grid-cols-2">
            <label className="choice">
              <input type="radio" name="status" value="published" defaultChecked={v.status !== "draft"} />
              <span><span className="block font-medium">Published</span><span className="block text-sm text-navy-soft">Visible on the website, open for RSVPs.</span></span>
            </label>
            <label className="choice">
              <input type="radio" name="status" value="draft" defaultChecked={v.status === "draft"} />
              <span><span className="block font-medium">Draft</span><span className="block text-sm text-navy-soft">Hidden from the website until you publish.</span></span>
            </label>
          </div>
        )}
      </Fieldset>

      <div className="flex flex-wrap items-center gap-4">
        <SubmitButton pendingText="Saving…">{mode === "create" ? "Create event" : "Save changes"}</SubmitButton>
      </div>
    </form>
  );
}
