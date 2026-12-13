import type { ClubEvent } from "@/lib/types";

/** A seat price above zero means guests pay online to reserve. */
export const isPaidEvent = (e: Pick<ClubEvent, "seatPriceCents">) => (e.seatPriceCents ?? 0) > 0;
