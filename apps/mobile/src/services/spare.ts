// "I have 2 spare hours": which places fit the time you have, in daylight. Pure, so it can be checked
// without the app; the caller does the routing.
import type { Route } from '@/data/types';
import { buildSchedule, legSeconds, type OffsetAt } from './schedule';
import { sunDay } from './sun';

export interface SparePlace { placeId: string; category: string; lat: number; lng: number; detourMin: number; visitMin: number; score: number; }
export interface TimedPoint { id: string; lat: number; lng: number; visitMin: number; }

export const MAX_PICKS = 4;
const POOL = 30;

const cost = (p: SparePlace) => p.detourMin + p.visitMin;

/**
 * Up to four places whose estimated time fits, taking the best mix: higher scores win, a second place
 * of the same kind counts half, and places in `avoid` count for much less.
 */
export function pickStops<T extends SparePlace>(places: T[], spareMin: number, avoid: ReadonlySet<string> = new Set()): T[] {
  const weight = (p: T) => (0.3 + p.score) * (avoid.has(p.placeId) ? 0.2 : 1);
  // Places with no visit time are overnight stays, not something to fit into a spare hour.
  const pool = places.filter((p) => p.visitMin > 0 && cost(p) <= spareMin).sort((a, b) => weight(b) - weight(a)).slice(0, POOL);
  let best: T[] = [];
  let bestValue = 0;
  let bestCost = Infinity;
  const chosen: T[] = [];
  const kinds: Record<string, number> = {};

  function walk(from: number, used: number, value: number) {
    if (value > bestValue + 1e-9 || (value > bestValue - 1e-9 && used < bestCost)) { best = [...chosen]; bestValue = value; bestCost = used; }
    if (chosen.length === MAX_PICKS) return;
    for (let i = from; i < pool.length; i++) {
      const p = pool[i];
      if (used + cost(p) > spareMin) continue;
      const seen = kinds[p.category] ?? 0;
      kinds[p.category] = seen + 1;
      chosen.push(p);
      walk(i + 1, used + cost(p), value + weight(p) * 0.5 ** seen);
      chosen.pop();
      kinds[p.category] = seen;
    }
  }
  walk(0, 0, 0);
  return best;
}

/** Whether a visit would start before sunrise or run past sunset. */
export function isDark(date: string, lat: number, lng: number, arriveMs: number, leaveMs: number) {
  const sun = sunDay(date, lat, lng);
  return (sun.sunset !== null && leaveMs > sun.sunset) || (sun.sunrise !== null && arriveMs < sun.sunrise);
}

/**
 * Arrival time at every point along a route (first point is the start), and which of `picked` would be
 * visited in the dark. Null when the route cannot be timed.
 */
export function timeStops(o: { points: TimedPoint[]; route: Route; date: string; startMin: number; offset: OffsetAt; picked: ReadonlySet<string> }) {
  const legS = legSeconds(o.route, o.points);
  if (!legS) return null;
  const slots = buildSchedule({ points: o.points, legS, date: o.date, startMin: o.startMin, offset: o.offset });
  const dark = slots.filter((s) => {
    const p = o.points[s.i];
    return s.arriveMs !== undefined && o.picked.has(p.id) && isDark(s.date, p.lat, p.lng, s.arriveMs, s.arriveMs + p.visitMin * 60000);
  }).map((s) => o.points[s.i].id);
  return { slots, dark };
}

export interface Tried { extraDriveMin: number; dark: string[]; }

/**
 * Picks places, has the caller route them, and tries again if the real drive runs over the time or a
 * place would be reached after dark.
 */
export async function planSpare<T extends SparePlace, R extends Tried>(o: {
  places: T[];
  spareMin: number;
  avoid?: ReadonlySet<string>;
  tryPicks: (picks: T[]) => Promise<R>;
}): Promise<{ picks: T[]; result: R } | { picks: null; reason: 'no-fit' | 'dark' }> {
  let budget = o.spareMin;
  const out = new Set<string>();
  for (let attempt = 0; attempt < 6; attempt++) {
    const picks = pickStops(o.places.filter((p) => !out.has(p.placeId)), budget, o.avoid);
    if (!picks.length) break;
    const result = await o.tryPicks(picks);
    if (result.dark.length) { result.dark.forEach((id) => out.add(id)); continue; }
    const total = result.extraDriveMin + picks.reduce((a, p) => a + p.visitMin, 0);
    if (total <= o.spareMin) return { picks, result };
    // The road is slower than the estimate: aim lower by what it ran over.
    budget -= Math.max(10, total - o.spareMin);
  }
  return { picks: null, reason: out.size ? 'dark' : 'no-fit' };
}
