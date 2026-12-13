"use client";

import { useActionState, useEffect, useRef } from "react";
import { sendContact, type FormState } from "@/app/actions";
import { Heart } from "@/components/brand/Ornaments";
import { FormAlert, SpamGuards, SubmitButton, TextArea, TextField } from "./Fields";

export function ContactForm() {
  const [state, action] = useActionState(sendContact, { status: "idle", version: 0 } as FormState);
  const doneRef = useRef<HTMLDivElement>(null);
  const v = (state.values ?? {}) as Record<string, string>;
  const e = state.errors ?? {};
  useEffect(() => {
    if (state.status === "success") doneRef.current?.focus();
  }, [state]);

  if (state.status === "success") {
    return (
      <div ref={doneRef} tabIndex={-1} aria-live="polite" className="py-8 text-center outline-none">
        <p className="script text-[3rem] leading-none text-navy">Thank you!</p>
        <div className="mt-4 flex items-center justify-center gap-3" aria-hidden="true">
          <span className="h-px w-12 bg-champagne" /><Heart className="h-3 w-3" /><span className="h-px w-12 bg-champagne" />
        </div>
        <p className="mx-auto mt-4 max-w-sm text-navy-soft">Your note has been received. We&rsquo;ll reply to the email address you gave us.</p>
      </div>
    );
  }
  return (
    <form key={state.version} action={action} noValidate className="relative space-y-5">
      <SpamGuards />
      <FormAlert message={state.status === "error" ? state.message : undefined} />
      <TextField name="name" label="Your name" required autoComplete="name" defaultValue={v.name} error={e.name} />
      <TextField name="email" label="Email address" type="email" required autoComplete="email" inputMode="email" defaultValue={v.email} error={e.email} />
      <TextArea name="message" label="Message" required rows={6} maxLength={3000} defaultValue={v.message} error={e.message} />
      <SubmitButton pendingText="Sending…">Send note</SubmitButton>
    </form>
  );
}
