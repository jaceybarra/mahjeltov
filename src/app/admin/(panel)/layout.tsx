import Link from "next/link";
import { logout } from "@/app/admin/actions";
import { AdminNav } from "@/components/admin/AdminNav";
import { requireAdmin } from "@/lib/auth";
import { isDevMode, isEmailConfigured, isPaymentsConfigured } from "@/lib/config";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin();
  return (
    <>
      {(isDevMode || !isEmailConfigured || !isPaymentsConfigured) && (
        <div role="note" className="bg-ink px-4 py-2 text-center text-[0.78rem] text-cream">
          {isDevMode ? "Development mode: changes are saved to a local file, not the live database." : ""}
          {!isEmailConfigured ? " Emails are not being sent until Resend is connected." : ""}
          {!isPaymentsConfigured ? " Online seat payments are off until Stripe is connected." : ""}
        </div>
      )}
      <header className="border-b border-champagne/70 bg-paper">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-8">
          <Link href="/admin" className="flex items-baseline gap-3">
            <span className="script text-[2.2rem] leading-none text-navy">Mahjletov</span>
            <span className="text-[0.68rem] font-semibold tracking-[0.24em] text-antique uppercase">Organizer</span>
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <span className="hidden text-navy-soft md:inline">{session.email}</span>
            <Link href="/" className="text-navy underline decoration-champagne underline-offset-4" target="_blank">View website<span className="sr-only"> (opens in a new tab)</span></Link>
            <form action={logout}>
              <button type="submit" className="min-h-11 text-navy underline decoration-champagne underline-offset-4">Sign out</button>
            </form>
          </div>
        </div>
        <AdminNav />
      </header>
      <main id="main" className="mx-auto max-w-6xl px-5 py-10 sm:px-8">{children}</main>
    </>
  );
}
