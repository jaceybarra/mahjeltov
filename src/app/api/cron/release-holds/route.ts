import { config } from "@/lib/config";
import { releaseHolds } from "@/lib/payments";

/**
 * Daily safety sweep for seat holds that ran out (vercel.json schedules it).
 * Holds are also released whenever an event page is viewed or someone RSVPs.
 * Vercel sends "Authorization: Bearer CRON_SECRET".
 */
export async function GET(req: Request) {
  if (!config.cronSecret || req.headers.get("authorization") !== `Bearer ${config.cronSecret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  return Response.json(await releaseHolds());
}
