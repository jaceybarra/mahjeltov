import { DevBanner } from "@/components/layout/DevBanner";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";

/** Public site chrome: header, main content, watercolor footer. */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative overflow-x-clip">
      <DevBanner />
      <SiteHeader />
      <main id="main" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
