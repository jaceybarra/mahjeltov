import { redirect } from "next/navigation";
import { Mountains } from "@/components/brand/Ornaments";
import { getAdminSession, DEV_DEFAULT_PASSWORD } from "@/lib/auth";
import { config, isDevMode } from "@/lib/config";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await getAdminSession()) redirect("/admin");
  const devHint = isDevMode && !config.admin.devPassword && !config.isProduction;
  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-16">
      <div className="frame-double w-full max-w-md px-7 py-10 sm:px-10">
        <Mountains variant="crest" priority className="mx-auto h-auto w-40" />
        <p className="script mt-1 text-center text-[3rem] leading-none text-navy">Mahjletov</p>
        <h1 className="mt-3 text-center font-sans text-[0.8rem] font-semibold tracking-[0.26em] uppercase">Organizer sign in</h1>
        <div className="mt-8"><LoginForm /></div>
        {devHint && (
          <p className="mt-6 border-t border-champagne/60 pt-4 text-center text-sm text-navy-soft">
            Development mode: use any email and the password <code className="font-semibold text-navy">{DEV_DEFAULT_PASSWORD}</code>.
          </p>
        )}
      </div>
    </main>
  );
}
