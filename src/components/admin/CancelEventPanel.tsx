"use client";

import { useActionState, useState } from "react";
import { cancelEvent } from "@/app/admin/actions";
import type { FormState } from "@/app/actions";
import { FormAlert, SubmitButton, TextArea } from "@/components/forms/Fields";

export function CancelEventPanel({ id, guestCount }: { id: string; guestCount: number }) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(cancelEvent, { status: "idle", version: 0 } as FormState);

  if (state.status === "success") return <div role="status" className="border-l-2 border-sage bg-sage/10 px-4 py-3 text-sage-deep">{state.message}</div>;

  return (
    <section className="border border-danger/30 bg-paper p-5 sm:p-7">
      <h2 className="font-sans text-[0.8rem] font-semibold tracking-[0.2em] text-danger uppercase">Cancel this event</h2>
      {!open ? (
        <>
          <p className="mt-2 text-navy-soft">The event stays on the website marked as cancelled, and no one can RSVP.</p>
          <button type="button" onClick={() => setOpen(true)} className="btn btn-secondary mt-4 !border-danger !text-danger hover:!bg-danger hover:!text-cream">Cancel event…</button>
        </>
      ) : (
        <form action={action} className="mt-4 space-y-4">
          <input type="hidden" name="id" value={id} />
          <FormAlert message={state.status === "error" ? state.message : undefined} />
          <label className="choice">
            <input type="checkbox" name="notify" defaultChecked={guestCount > 0} />
            <span>Email everyone who RSVP&rsquo;d ({guestCount} {guestCount === 1 ? "person" : "people"}) to let them know</span>
          </label>
          <TextArea name="note" label="Note to include in the email" rows={3} maxLength={1000} placeholder="So sorry, we'll reschedule soon!" />
          <div className="flex flex-wrap gap-3">
            <SubmitButton pendingText="Cancelling…" className="btn btn-primary !border-danger !bg-danger">Yes, cancel the event</SubmitButton>
            <button type="button" onClick={() => setOpen(false)} className="btn btn-secondary">Keep it</button>
          </div>
        </form>
      )}
    </section>
  );
}
