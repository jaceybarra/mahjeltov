"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { cancelRsvp } from "@/app/actions";

/** Two-step cancel, so nobody cancels by accident. */
export function CancelReservation({ token, waitlisted = false, held = false, refundNote }: { token: string; waitlisted?: boolean; held?: boolean; refundNote?: string }) {
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();

  if (message) return <p role="status" className={message.ok ? "text-navy" : "text-danger"}>{message.text}</p>;

  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} className="btn btn-quiet">
        {waitlisted ? "Leave the waitlist" : held ? "I can't come after all" : "Cancel my reservation"}
      </button>
    );
  }
  return (
    <div role="group" aria-labelledby="cancel-q" className="w-full max-w-sm border border-champagne/70 bg-cream p-5">
      <p id="cancel-q" className="font-[family-name:var(--font-display)] text-xl text-navy">
        {waitlisted ? "Leave the waitlist?" : held ? "Release this seat? You won't be charged." : "Cancel your seat? It will go to the next person waiting."}
      </p>
      {refundNote && <p className="mt-2 text-sm text-navy-soft">{refundNote}</p>}
      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-center">
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await cancelRsvp(token);
              setMessage({ ok: r.ok, text: r.message });
              router.refresh();
            })
          }
          className="btn btn-primary"
        >
          {pending ? "Cancelling…" : "Yes, cancel"}
        </button>
        <button type="button" onClick={() => setConfirming(false)} className="btn btn-secondary" disabled={pending}>
          Keep it
        </button>
      </div>
    </div>
  );
}
