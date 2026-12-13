/** Small, plain building blocks for the organizer dashboard. */

export function AdminTitle({ title, intro, actions }: { title: string; intro?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[2.4rem] sm:text-[2.8rem]">{title}</h1>
        {intro && <div className="mt-2 max-w-2xl text-navy-soft">{intro}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </div>
  );
}

export function Panel({ title, children, className = "" }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`border border-champagne/70 bg-paper p-5 sm:p-7 ${className}`}>
      {title && <h2 className="mb-5 font-sans text-[0.8rem] font-semibold tracking-[0.2em] uppercase">{title}</h2>}
      {children}
    </section>
  );
}

export function Badge({ tone = "navy", children }: { tone?: "navy" | "sage" | "gold" | "danger" | "muted"; children: React.ReactNode }) {
  const tones = {
    navy: "border-navy/40 text-navy bg-mist",
    sage: "border-sage/60 text-sage-deep bg-sage/10",
    gold: "border-antique/50 text-antique bg-champagne/10",
    danger: "border-danger/50 text-danger bg-danger/5",
    muted: "border-navy-soft/30 text-navy-soft bg-transparent",
  };
  return <span className={`inline-block whitespace-nowrap border px-2 py-0.5 text-[0.68rem] font-semibold tracking-[0.12em] uppercase ${tones[tone]}`}>{children}</span>;
}

export function Notice({ tone = "success", children }: { tone?: "success" | "error"; children: React.ReactNode }) {
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`mb-6 border-l-2 px-4 py-3 ${tone === "error" ? "border-danger bg-danger/5 text-danger" : "border-sage bg-sage/10 text-sage-deep"}`}>
      {children}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="border border-dashed border-champagne px-5 py-8 text-center text-navy-soft">{children}</p>;
}
