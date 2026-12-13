/**
 * All club events happen in Utah, so every date is shown in America/Denver,
 * whatever timezone the visitor's phone is set to.
 */
export const CLUB_TZ = "America/Denver";

function parts(date: Date, tz = CLUB_TZ) {
  const f = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  });
  const o: Record<string, number> = {};
  for (const p of f.formatToParts(date)) if (p.type !== "literal") o[p.type] = Number(p.value);
  return o as { year: number; month: number; day: number; hour: number; minute: number; second: number };
}

/** Offset of the club timezone from UTC at a given instant, in minutes. */
export function tzOffsetMinutes(date: Date, tz = CLUB_TZ) {
  const p = parts(date, tz);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return Math.round((asUtc - date.getTime()) / 60000);
}

/** "2027-01-14" + "19:00" in Denver → UTC ISO string. */
export function denverToUtcIso(date: string, time: string): string {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  let off = tzOffsetMinutes(new Date(guess));
  let ts = guess - off * 60000;
  const off2 = tzOffsetMinutes(new Date(ts));
  if (off2 !== off) ts = guess - off2 * 60000;
  return new Date(ts).toISOString();
}

/** UTC ISO → { date: "YYYY-MM-DD", time: "HH:MM" } in Denver, for form inputs. */
export function utcIsoToDenverInputs(iso: string) {
  const p = parts(new Date(iso));
  const pad = (n: number) => String(n).padStart(2, "0");
  return { date: `${p.year}-${pad(p.month)}-${pad(p.day)}`, time: `${pad(p.hour)}:${pad(p.minute)}` };
}

/** ISO 8601 with the Denver offset, e.g. 2027-01-14T19:00:00-07:00 (structured data). */
export function isoWithDenverOffset(iso: string) {
  const d = new Date(iso);
  const off = tzOffsetMinutes(d);
  const { date, time } = utcIsoToDenverInputs(iso);
  const sign = off <= 0 ? "-" : "+";
  const a = Math.abs(off);
  return `${date}T${time}:00${sign}${String(Math.floor(a / 60)).padStart(2, "0")}:${String(a % 60).padStart(2, "0")}`;
}

const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", { timeZone: CLUB_TZ, ...opts });

export const formatLongDate = (iso: string) => fmt({ weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(new Date(iso));
export const formatDate = (iso: string) => fmt({ weekday: "long", month: "long", day: "numeric" }).format(new Date(iso));
export const formatShortDate = (iso: string) => fmt({ month: "short", day: "numeric" }).format(new Date(iso));
export const formatMonth = (iso: string) => fmt({ month: "long" }).format(new Date(iso));
export const formatDay = (iso: string) => fmt({ day: "numeric" }).format(new Date(iso));
export const formatWeekday = (iso: string) => fmt({ weekday: "long" }).format(new Date(iso));
export const formatTime = (iso: string) => fmt({ hour: "numeric", minute: "2-digit" }).format(new Date(iso)).replace(":00", "");
export const formatTimeRange = (start: string, end: string) => `${formatTime(start)} – ${formatTime(end)}`;
export const formatDateTime = (iso: string) => `${formatDate(iso)} at ${formatTime(iso)}`;
