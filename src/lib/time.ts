export const DELIVERY_TIMEZONE = "America/New_York";
export const DELIVERY_HOUR = 7;
/** The daily job is scheduled for this UTC hour (see vercel.json). */
export const CRON_UTC_HOUR = 10;

function partsIn(timeZone: string, date: Date): Record<string, number> {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(date);
  const out: Record<string, number> = {};
  for (const p of parts) if (p.type !== "literal") out[p.type] = Number(p.value);
  return out;
}

/** Calendar date in the delivery timezone, as YYYY-MM-DD. */
export function dateKeyFor(now: Date, timeZone = DELIVERY_TIMEZONE): string {
  const p = partsIn(timeZone, now);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

/** The instant at which the given wall-clock hour occurs on that date in the zone. */
export function zonedTime(dateKey: string, hour: number, timeZone = DELIVERY_TIMEZONE): Date {
  const [y, m, d] = dateKey.split("-").map(Number);
  const asUtc = Date.UTC(y, m - 1, d, hour, 0, 0);
  // How far the zone's wall clock is from UTC at roughly that instant.
  const p = partsIn(timeZone, new Date(asUtc));
  const wall = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return new Date(asUtc - (wall - asUtc));
}

/** When the brief for a given date should land in inboxes: 7:00 AM Eastern. */
export function deliveryTimeFor(dateKey: string): Date {
  return zonedTime(dateKey, DELIVERY_HOUR);
}

/** "Friday, December 11, 2026" for a date key. */
export function longDate(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(Date.UTC(y, m - 1, d, 12)));
}

/**
 * The date of the first brief someone signing up now will receive. Once the
 * day's job has run, the next brief is tomorrow's.
 */
export function firstDeliveryDateKey(now: Date): string {
  const today = dateKeyFor(now);
  const [y, m, d] = dateKeyFor(now, "UTC").split("-").map(Number);
  const todaysRun = Date.UTC(y, m - 1, d, CRON_UTC_HOUR);
  if (now.getTime() < todaysRun && now.getTime() < deliveryTimeFor(today).getTime()) {
    return today;
  }
  const next = new Date(deliveryTimeFor(today).getTime() + 26 * 3600 * 1000);
  return dateKeyFor(next);
}
