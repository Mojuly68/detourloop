// When you will be at each point of a trip. Everything here is an estimate from drive and visit times:
// no traffic, no breaks. Pure functions, so they can be checked without the app.
import type { LngLat, Route } from '@/data/types';

export interface SchedulePoint { lat: number; lng: number; visitMin: number; }

export interface Slot {
  /** Index into the points that were passed in. */
  i: number;
  /** 1 for the first travel day. */
  day: number;
  /** Local calendar date of that travel day. */
  date: string;
  arriveMs?: number;
  departMs?: number;
  /** The next leg would have ended too late, so it starts the following morning. */
  overnight?: boolean;
}

/** A travel day ends at 9 PM: a leg that would arrive later starts the next morning instead. */
export const DAY_END_MIN = 21 * 60;
/** "Arrive at golden hour" never asks anyone to set off before this. */
const EARLIEST_START_MIN = 4 * 60;

/** Roughly the distance in km, good enough to find the closest point on a route. */
function km(a: LngLat, lat: number, lng: number) {
  const x = (a[0] - lng) * Math.cos((lat * Math.PI) / 180);
  const y = a[1] - lat;
  return Math.sqrt(x * x + y * y) * 111.32;
}

/**
 * Seconds of travel between consecutive points. Uses the route's own legs when they match the points;
 * otherwise splits the route's total time by distance along the line. Null when there is no route.
 */
export function legSeconds(route: Route | undefined, points: SchedulePoint[]): number[] | null {
  if (points.length < 2) return [];
  if (!route) return null;
  if (route.legs && route.legs.length === points.length - 1) return route.legs.map((l) => l.durationS);
  const c = route.coords;
  if (c.length < 2) return null;

  const along = [0];
  for (let i = 1; i < c.length; i++) along.push(along[i - 1] + km(c[i - 1], c[i][1], c[i][0]));
  const total = along[along.length - 1];
  if (!total) return null;

  let from = 0;
  const marks = points.map((p, n) => {
    if (n === 0) return 0;
    if (n === points.length - 1) return total;
    let best = Infinity;
    for (let i = from; i < c.length; i++) best = Math.min(best, km(c[i], p.lat, p.lng));
    // The first pass close by, so an out-and-back route does not jump to the way home.
    for (let i = from; i < c.length; i++) if (km(c[i], p.lat, p.lng) <= best + 0.2) { from = i; break; }
    return along[from];
  });
  return marks.slice(1).map((m, i) => (route.durationS * Math.max(0, m - marks[i])) / total);
}

/** The UTC offset, in seconds, of a time zone at an instant. `fallbackS` if the engine cannot say. */
export function zoneOffset(ms: number, tz: string | undefined, fallbackS: number): number {
  if (!tz) return fallbackS;
  try {
    const s = new Date(ms).toLocaleString('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
    const m = s.match(/(\d+)\/(\d+)\/(\d+),?\D+(\d+):(\d+)/);
    if (!m) return fallbackS;
    const off = (Date.UTC(+m[3], +m[1] - 1, +m[2], +m[4] % 24, +m[5]) - Math.floor(ms / 60000) * 60000) / 1000;
    return Math.abs(off) <= 14 * 3600 ? off : fallbackS;
  } catch {
    return fallbackS;
  }
}

export type OffsetAt = (i: number, ms: number) => number;

export function localParts(ms: number, offsetS: number) {
  const d = new Date(ms + offsetS * 1000);
  return { date: d.toISOString().slice(0, 10), min: d.getUTCHours() * 60 + d.getUTCMinutes() };
}

export const addDays = (date: string, n: number) => new Date(Date.parse(date + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);

/** A local date and time of day at point `i`, as UTC milliseconds. */
function toUtc(date: string, min: number, i: number, offset: OffsetAt) {
  const wall = Date.parse(date + 'T00:00:00Z') + min * 60000;
  return wall - offset(i, wall - offset(i, wall) * 1000) * 1000;
}

export function buildSchedule(o: {
  points: SchedulePoint[];
  legS: number[];
  date: string;
  /** Minutes after local midnight that each travel day starts. */
  startMin: number;
  offset: OffsetAt;
  /** Do not break the drive into days before this point (the one the start time was chosen for). */
  straightTo?: number;
}): Slot[] {
  const { points, legS, startMin, offset, straightTo = 0 } = o;
  let date = o.date;
  let day = 1;
  let t = toUtc(date, startMin, 0, offset);
  const slots: Slot[] = [{ i: 0, day, date, departMs: points.length > 1 ? t : undefined }];
  let drivenToday = false;

  for (let i = 1; i < points.length; i++) {
    let arrive = t + legS[i - 1] * 1000;
    let local = localParts(arrive, offset(i, arrive));
    const late = local.date > date || local.min > DAY_END_MIN;
    if (late && drivenToday && i > straightTo) {
      day += 1;
      date = addDays(date, 1);
      t = Math.max(t, toUtc(date, startMin, i - 1, offset));
      slots[i - 1].departMs = t;
      slots[i - 1].overnight = true;
      arrive = t + legS[i - 1] * 1000;
      local = localParts(arrive, offset(i, arrive));
    }
    // One leg longer than a day still has to end somewhere: move the day on with it.
    if (local.date > date) { day += daysBetween(date, local.date); date = local.date; }
    drivenToday = true;
    t = arrive + points[i].visitMin * 60000;
    slots.push({ i, day, date, arriveMs: arrive, departMs: i < points.length - 1 ? t : undefined });
  }
  return slots;
}

/**
 * The time to set off (minutes after local midnight, on `date`) to reach point `i` at `targetMs`,
 * driving straight there with the planned visits on the way. Null if that means leaving before 4 AM.
 */
export function startFor(o: { targetMs: number; i: number; points: SchedulePoint[]; legS: number[]; date: string; offset: OffsetAt }): number | null {
  let start = o.targetMs;
  for (let n = 0; n < o.i; n++) start -= o.legS[n] * 1000 + (n > 0 ? o.points[n].visitMin * 60000 : 0);
  const local = localParts(start, o.offset(0, start));
  if (local.date !== o.date || local.min < EARLIEST_START_MIN) return null;
  return Math.floor(local.min / 5) * 5;
}
