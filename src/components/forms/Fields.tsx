"use client";

import { useEffect, useId, useState } from "react";
import { useFormStatus } from "react-dom";

type Common = { name: string; label: string; error?: string; hint?: string; required?: boolean; className?: string };

function Label({ htmlFor, label, required }: { htmlFor: string; label: string; required?: boolean }) {
  return (
    <label htmlFor={htmlFor} className="field-label">
      {label}
      {required ? <span className="text-antique" aria-hidden="true"> *</span> : <span className="ml-1 font-normal normal-case tracking-normal text-navy-soft">(optional)</span>}
    </label>
  );
}

function Messages({ id, error, hint }: { id: string; error?: string; hint?: string }) {
  return (
    <>
      {hint && <p id={`${id}-hint`} className="field-hint">{hint}</p>}
      {error && <p id={`${id}-error`} className="field-error" role="alert">{error}</p>}
    </>
  );
}

const describedBy = (id: string, error?: string, hint?: string) => [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;

export function TextField({ name, label, error, hint, required, className = "", type = "text", defaultValue, autoComplete, inputMode, placeholder, maxLength }: Common & {
  type?: string; defaultValue?: string; autoComplete?: string; inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"]; placeholder?: string; maxLength?: number;
}) {
  const id = useId();
  return (
    <div className={className}>
      <Label htmlFor={id} label={label} required={required} />
      <input
        id={id} name={name} type={type} defaultValue={defaultValue} autoComplete={autoComplete} inputMode={inputMode}
        placeholder={placeholder} maxLength={maxLength} required={required}
        aria-invalid={error ? true : undefined} aria-describedby={describedBy(id, error, hint)}
        className="field-input"
      />
      <Messages id={id} error={error} hint={hint} />
    </div>
  );
}

export function TextArea({ name, label, error, hint, required, className = "", defaultValue, rows = 4, maxLength, placeholder }: Common & { defaultValue?: string; rows?: number; maxLength?: number; placeholder?: string }) {
  const id = useId();
  return (
    <div className={className}>
      <Label htmlFor={id} label={label} required={required} />
      <textarea
        id={id} name={name} rows={rows} defaultValue={defaultValue} maxLength={maxLength} required={required} placeholder={placeholder}
        aria-invalid={error ? true : undefined} aria-describedby={describedBy(id, error, hint)}
        className="field-input resize-y"
      />
      <Messages id={id} error={error} hint={hint} />
    </div>
  );
}

export function ChoiceGroup({ name, label, options, type, error, hint, required, defaultValue, className = "", columns = 2 }: Common & {
  options: Record<string, string>; type: "radio" | "checkbox"; defaultValue?: string | string[]; columns?: 1 | 2;
}) {
  const id = useId();
  const selected = new Set(Array.isArray(defaultValue) ? defaultValue : defaultValue ? [defaultValue] : []);
  return (
    <fieldset className={className} aria-describedby={describedBy(id, error, hint)} aria-invalid={error ? true : undefined}>
      <legend className="field-label">
        {label}
        {required ? <span className="text-antique" aria-hidden="true"> *</span> : <span className="ml-1 font-normal normal-case tracking-normal text-navy-soft">(optional)</span>}
      </legend>
      <div className={`grid gap-2 ${columns === 2 ? "grid-cols-2" : ""}`}>
        {Object.entries(options).map(([value, text]) => (
          <label key={value} className="choice">
            <input type={type} name={name} value={value} defaultChecked={selected.has(value)} required={type === "radio" && required} />
            <span className="text-[0.95rem] text-ink">{text}</span>
          </label>
        ))}
      </div>
      <Messages id={id} error={error} hint={hint} />
    </fieldset>
  );
}

/** Hidden anti-spam fields. People never see or fill these. */
export function SpamGuards() {
  const [started, setStarted] = useState(0);
  useEffect(() => setStarted(Date.now()), []);
  return (
    <>
      <input type="hidden" name="startedAt" value={started || ""} readOnly />
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Leave this empty
          <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>
    </>
  );
}

export function SubmitButton({ children, pendingText, className = "btn btn-primary w-full sm:w-auto" }: { children: React.ReactNode; pendingText: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} aria-disabled={pending}>
      {pending ? (
        <>
          <span aria-hidden="true" className="inline-block h-3 w-3 animate-spin rounded-full border border-current border-t-transparent" />
          {pendingText}
        </>
      ) : (
        children
      )}
    </button>
  );
}

export function FormAlert({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <div role="alert" className="border-l-2 border-danger bg-danger/5 px-4 py-3 text-[0.95rem] text-danger">
      {message}
    </div>
  );
}

/** Honest note shown whenever an email could not be sent. */
export function EmailNote({ outcome, what }: { outcome?: string; what: string }) {
  if (outcome === "sent") return <p className="text-sm text-navy-soft">We&rsquo;ve emailed you {what}.</p>;
  if (outcome === "failed")
    return <p className="text-sm text-danger">We saved your details, but the email with {what} could not be sent. Please keep this page handy.</p>;
  return (
    <p className="text-sm text-navy-soft">
      <span className="font-semibold">Note:</span> email isn&rsquo;t set up on this site yet, so no email was sent. Please keep this page handy.
    </p>
  );
}
