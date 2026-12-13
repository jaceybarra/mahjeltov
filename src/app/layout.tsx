import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Great_Vibes, Montserrat } from "next/font/google";
import { BrandDefs } from "@/components/brand/BrandDefs";
import { RevealObserver } from "@/components/ui/Reveal";
import { brand } from "@/content/site";
import { config } from "@/lib/config";
import "./globals.css";

const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});
const script = Great_Vibes({ subsets: ["latin"], weight: "400", variable: "--font-script-face", display: "swap" });
const sans = Montserrat({ subsets: ["latin"], variable: "--font-montserrat", display: "swap" });

const description =
  "Mahjletov is the Traverse Mountain Mahjong Club in Lehi, Utah: monthly socials, friendly games and a warm welcome for new players. Good Fortune. Great Friends. Beautiful Tiles.";

export const metadata: Metadata = {
  metadataBase: new URL(config.siteUrl),
  title: { default: `${brand.name} · ${brand.fullName}`, template: `%s · ${brand.name}` },
  description,
  applicationName: brand.name,
  keywords: ["Mahjong Lehi", "Mahjong Utah", "Traverse Mountain", "Mahjong club Utah County", "learn Mahjong Lehi", "Mahjletov"],
  openGraph: {
    type: "website",
    siteName: brand.name,
    title: `${brand.name}: ${brand.fullName}`,
    description: brand.tagline,
    locale: "en_US",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Mahjletov, Traverse Mountain Mahjong Club. Good Fortune. Great Friends. Beautiful Tiles." }],
  },
  twitter: { card: "summary_large_image", title: `${brand.name}: ${brand.fullName}`, description: brand.tagline, images: ["/og.png"] },
};

export const viewport: Viewport = {
  themeColor: "#F8F7F1",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-US" className={`${display.variable} ${script.variable} ${sans.variable}`} suppressHydrationWarning>
      <head>
        {/* Mark JS as available before first paint so reveal effects never flash. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body className="min-h-screen">
        <BrandDefs />
        {children}
        <RevealObserver />
      </body>
    </html>
  );
}
