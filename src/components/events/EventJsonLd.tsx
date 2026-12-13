import { isPaidEvent } from "@/lib/data/paid";
import { brand } from "@/content/site";
import { config } from "@/lib/config";
import { isoWithDenverOffset } from "@/lib/time";
import type { PublicEvent } from "@/lib/types";

/**
 * schema.org Event data for search engines. Only for real (non-sample),
 * published events, and only with the public, general location.
 */
export function EventJsonLd({ event: e }: { event: PublicEvent }) {
  if (e.isSample || e.status === "draft") return null;
  const data = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: e.title,
    description: e.description || `${brand.monthlyEvent}: ${brand.tagline}`,
    startDate: isoWithDenverOffset(e.startsAt),
    endDate: isoWithDenverOffset(e.endsAt),
    eventStatus: e.status === "cancelled" ? "https://schema.org/EventCancelled" : "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: {
      "@type": "Place",
      name: e.publicLocation || "Traverse Mountain",
      address: { "@type": "PostalAddress", addressLocality: brand.locality, addressRegion: brand.region, addressCountry: "US" },
    },
    image: [e.imageUrl || `${config.siteUrl}/og.png`],
    organizer: { "@type": "Organization", name: `${brand.name}, ${brand.fullName}`, url: config.siteUrl },
    url: `${config.siteUrl}/events/${e.slug}`,
    ...(e.registrationState === "open" || e.registrationState === "waitlist"
      ? { offers: { "@type": "Offer", url: `${config.siteUrl}/events/${e.slug}`, availability: e.registrationState === "open" ? "https://schema.org/InStock" : "https://schema.org/SoldOut", ...(isPaidEvent(e) ? { price: (e.seatPriceCents! / 100).toFixed(2), priceCurrency: "USD" } : {}), ...(e.price ? { description: e.price } : {}) } }
      : {}),
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
