import type { MetadataRoute } from "next";
import { config } from "@/lib/config";
import { getUpcomingPublicEvents } from "@/lib/data/store";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = config.siteUrl;
  const pages = ["", "/our-club", "/events", "/learn", "/gallery", "/contact", "/join", "/scorecard", "/privacy"].map((p) => ({
    url: `${base}${p}`,
    changeFrequency: p === "/events" || p === "" ? ("weekly" as const) : ("monthly" as const),
    priority: p === "" ? 1 : p === "/events" ? 0.9 : 0.6,
  }));
  let events: MetadataRoute.Sitemap = [];
  try {
    // Sample events never go in the sitemap.
    events = (await getUpcomingPublicEvents()).filter((e) => !e.isSample).map((e) => ({ url: `${base}/events/${e.slug}`, changeFrequency: "weekly" as const, priority: 0.8 }));
  } catch {
    events = [];
  }
  return [...pages, ...events];
}
