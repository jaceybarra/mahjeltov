"use client";

/** A submit button that asks "are you sure?" first. */
export function ConfirmButton({ message, children, className = "btn btn-quiet !min-h-10" }: { message: string; children: React.ReactNode; className?: string }) {
  return (
    <button type="submit" className={className} onClick={(e) => { if (!window.confirm(message)) e.preventDefault(); }}>
      {children}
    </button>
  );
}
