// The slides of a TravelReplay, and keeping the weather for their days while it can still be looked up.
import type { Media, Stop, Trip } from '@/data/types';
import { roundDistance, unitLabel } from './units';
import { canLookUp, getWeatherOn, weatherSpotKey } from './weather';

export type Slide = { kind: 'title' | 'photo' | 'end'; uri?: string; title: string; sub?: string; date?: string; lat?: number; lng?: number };

export function buildSlides(trip: Trip, media: Media[], title: string): Slide[] {
  const byStop = new Map<string, Stop>(trip.stops.map((s) => [s.id, s]));
  const photos = media.filter((m) => m.type === 'photo');
  const fmt = (s?: string) => (s ? new Date(s).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' }) : undefined);
  const o = trip.origin;
  // Weather is looked up only for a real date (a photo's capture date, else the trip's start date) and a real place.
  const dateOf = (iso?: string) => (iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(0, 10) : trip.startDate);
  return [
    { kind: 'title', title, date: trip.startDate, lat: o?.lat, lng: o?.lng, sub: [trip.startDate && fmt(trip.startDate + 'T12:00:00'), trip.route ? `${roundDistance(trip.route.distanceM / 1000).toLocaleString()} ${unitLabel()}` : undefined].filter(Boolean).join(' · ') },
    ...photos.map((m) => { const st = m.stopId ? byStop.get(m.stopId) : undefined; return { kind: 'photo' as const, uri: m.uri, title: m.caption || st?.name || trip.destination?.name || trip.title, sub: fmt(m.capturedAt), date: dateOf(m.capturedAt), lat: m.lat ?? st?.lat ?? o?.lat, lng: m.lng ?? st?.lng ?? o?.lng }; }),
    ...(photos.length === 0 ? trip.stops.filter((s) => s.status !== 'skipped').map((s) => ({ kind: 'photo' as const, uri: s.imageUrl, title: s.name, sub: undefined, date: trip.startDate, lat: s.lat, lng: s.lng })) : []),
    { kind: 'end', title: 'Every journey deserves a story.', sub: 'DetourLoop · TravelReplay' },
  ];
}

/** Most lookups for one trip: well above the 12 a Replay shows, so changing the photo choice still finds them. */
const PER_TRIP = 24;

/** Looks up, and so keeps, the weather for every place and day a Replay of this trip could show. */
export async function keepReplayWeather(trip: Trip, media: Media[]): Promise<void> {
  const seen = new Set<string>();
  // With photos, and without: a Replay with no photo picked shows the stops instead.
  for (const s of [...buildSlides(trip, media, ''), ...buildSlides(trip, [], '')]) {
    if (!s.date || s.lat == null || s.lng == null || !canLookUp(s.date)) continue;
    const key = weatherSpotKey(s.lat, s.lng, s.date);
    if (seen.has(key)) continue;
    if (seen.size >= PER_TRIP) return;
    seen.add(key);
    await getWeatherOn(s.lat, s.lng, s.date, trip.id);
  }
}

const swept = new Set<string>();

/**
 * Keeps weather for recent trips without anyone opening their Replay: by the time they do, the day may be
 * too old to look up. Once per app run for each trip (again if its start date or stops change).
 */
export async function keepRecentWeather(trips: Trip[], listMedia: (tripId: string) => Promise<Media[]>): Promise<void> {
  const recent = (iso?: string) => Boolean(iso) && canLookUp(iso!.slice(0, 10));
  const now = new Date().toISOString().slice(0, 10);
  const due = trips
    .filter((t) => !(t.startDate && t.startDate > now) && [t.startDate, t.endDate, t.completedAt, t.createdAt].some(recent))
    .slice(0, 8);
  for (const trip of due) {
    const mark = `${trip.id}:${trip.startDate}:${trip.stops.length}`;
    if (swept.has(mark)) continue;
    swept.add(mark);
    try { await keepReplayWeather(trip, await listMedia(trip.id)); } catch { swept.delete(mark); }
  }
}
