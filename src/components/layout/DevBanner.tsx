import { isDevMode, isEmailConfigured } from "@/lib/config";

/** A plain, honest notice whenever the site isn't connected to real services. */
export function DevBanner() {
  if (!isDevMode && isEmailConfigured) return null;
  const parts = [
    isDevMode && "Development mode: sample events, data saved to a local file only",
    !isEmailConfigured && "emails are not being sent",
  ].filter(Boolean);
  return (
    <div role="note" className="no-print relative z-[51] bg-ink px-4 py-2 text-center text-[0.72rem] leading-snug tracking-wide text-cream">
      <span className="font-semibold uppercase tracking-[0.18em] text-champagne">Preview</span>
      <span className="mx-2 text-champagne/60" aria-hidden="true">·</span>
      {parts.join("; ")}.
    </div>
  );
}
