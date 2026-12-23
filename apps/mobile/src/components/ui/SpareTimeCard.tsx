// "Got time to spare?" on the trip page: say how long, and get places that fit it, in daylight.
// Drive times come from the routing service; visit times are category estimates.
import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import type { Discovery, Trip } from '@/data/types';
import { useStore } from '@/state/store';
import { color, radius, space } from '@/theme/tokens';
import { Button, Icon, T } from '@/components/ui/primitives';
import { Photo } from '@/components/ui/media';
import { Stepper, clockMin, dayLabel, phoneOffset, todayHere, useTripPlan, type Plan } from '@/components/ui/tripPlan';
import { getForecast } from '@/services/forecast';
import { fmtMin } from '@/services/geo';
import { getRoute, insertStops, tripWaypoints } from '@/services/routing';
import { addDays, localParts, zoneOffset } from '@/services/schedule';
import { isDark, pickStops, planSpare, timeStops, type TimedPoint } from '@/services/spare';
import { sunDay } from '@/services/sun';
import { hasEntitlement } from '@/services/subscriptions';

const DEFAULT_SPARE = 120;
const STEP = 30;
const MAX_SPARE = 8 * 60;

interface Found {
  /** What was asked. A result is only shown while the question is still the same. */
  asked: string;
  message?: string;
  picks?: Discovery[];
  rows?: { d: Discovery; arrive: string }[];
  summary?: string;
  detail?: string;
  end?: string;
}

export function SpareTimeCard({ trip, places, onAdd }: { trip: Trip; places: Discovery[]; onAdd: (picks: Discovery[]) => Promise<void> }) {
  const { profile } = useStore();
  const [plan, change] = useTripPlan(trip);
  const [spare, setSpare] = useState(DEFAULT_SPARE);
  const [found, setFound] = useState<Found | null>(null);
  const [seen, setSeen] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState(false);

  if (!hasEntitlement(profile, 'spare_time')) {
    return (
      <Box>
        <T v="small" c={color.inkSoft}>Say how long you have and get places that fit it, in daylight. Part of DetourLoop Plus.</T>
        <Button small label="See Plus" icon="hourglass-outline" onPress={() => router.push('/paywall')} style={{ alignSelf: 'flex-start' }} />
      </Box>
    );
  }
  if (!plan) return null;

  const asked = [spare, plan.date, plan.startMin, trip.stops.map((s) => `${s.id}:${s.status}`).join(','), places.map((p) => p.placeId).join(',')].join('|');
  const shown = found?.asked === asked ? found : null;

  async function find(p: Plan, avoid: string[]) {
    setBusy(true);
    try {
      setFound({ asked, ...(await work(p, new Set(avoid))) });
    } catch {
      setFound({ asked, message: "Couldn't work out the route just now. Try again in a moment." });
    } finally { setBusy(false); }
  }

  async function work(p: Plan, avoid: Set<string>): Promise<Omit<Found, 'asked'>> {
    const active = trip.stops.filter((s) => s.status !== 'skipped');
    // With no destination, spare time means going out and coming back.
    const end = trip.destination ?? trip.origin;
    const way = (stops: { lat: number; lng: number }[]) => {
      const pts = tripWaypoints(trip.origin, stops, trip.destination);
      return trip.destination ? pts : [...pts, end];
    };
    const drive = async (stops: { lat: number; lng: number }[]) => {
      const r = await getRoute(way(stops), trip.transport);
      if (r.source === 'straight-line') throw new Error('no road route');
      return r;
    };
    const base = active.length || trip.destination ? await drive(active) : null;

    const [here, there] = await Promise.all([trip.origin, end].map((x) => getForecast(x.lat, x.lng).catch(() => undefined)));
    const zone = (f: typeof here, ms: number) => zoneOffset(ms, f?.tz, f?.offsetS ?? phoneOffset(ms));

    const added = new Set(trip.stops.map((s) => s.placeId));
    const open = places.filter((d) => !added.has(d.placeId));
    // Leave out places that would already be dark by the time you reach them.
    const reachable = open.filter((d) => {
      const points: TimedPoint[] = [
        { id: 'origin', lat: trip.origin.lat, lng: trip.origin.lng, visitMin: 0 },
        { id: d.placeId, lat: d.lat, lng: d.lng, visitMin: d.visitMin },
        ...(base && trip.destination ? [{ id: 'end', lat: end.lat, lng: end.lng, visitMin: 0 }] : []),
      ];
      const rough = base && trip.destination ? timeStops({ points, route: { ...base, legs: undefined }, date: p.date, startMin: p.startMin, offset: (_, ms) => zone(here, ms), picked: new Set([d.placeId]) }) : null;
      if (rough) return !rough.dark.length;
      const arrive = Date.parse(p.date + 'T00:00:00Z') + (p.startMin + d.detourMin / 2) * 60000 - zone(here, Date.parse(p.date + 'T12:00:00Z')) * 1000;
      return !isDark(p.date, d.lat, d.lng, arrive, arrive + d.visitMin * 60000);
    });

    const stopPoints = active.map((s) => ({ id: s.id, lat: s.lat, lng: s.lng, visitMin: s.visitMin ?? 0 }));
    const out = await planSpare({
      places: reachable,
      spareMin: spare,
      avoid,
      tryPicks: async (picks) => {
        const ids = new Set(picks.map((x) => x.placeId));
        const stops = insertStops(trip.origin, stopPoints, trip.destination, picks.map((x) => ({ id: x.placeId, lat: x.lat, lng: x.lng, visitMin: x.visitMin })));
        const route = await drive(stops);
        const points: TimedPoint[] = [{ id: 'origin', lat: trip.origin.lat, lng: trip.origin.lng, visitMin: 0 }, ...stops, { id: 'end', lat: end.lat, lng: end.lng, visitMin: 0 }];
        const offset = (i: number, ms: number) => zone(i === points.length - 1 ? there : here, ms);
        const timed = timeStops({ points, route, date: p.date, startMin: p.startMin, offset, picked: ids });
        if (!timed) throw new Error('no times');
        return { extraDriveMin: Math.max(0, (route.durationS - (base?.durationS ?? 0)) / 60), dark: timed.dark, points, slots: timed.slots, offset };
      },
    });

    if (!out.picks) {
      const dark = out.reason === 'dark' || (pickStops(open, spare).length > 0 && !pickStops(reachable, spare).length);
      return { message: dark ? 'What fits would be in the dark. Try an earlier start.' : `Nothing here fits in ${fmtMin(spare)}. Try more time.` };
    }

    const { picks, result } = out;
    const { points, slots, offset } = result;
    const clock = (ms: number, i: number) => clockMin(localParts(ms, offset(i, ms)).min);
    const visit = picks.reduce((a, x) => a + x.visitMin, 0);
    const rows = slots.flatMap((s) => {
      const d = picks.find((x) => x.placeId === points[s.i].id);
      return d && s.arriveMs !== undefined ? [{ d, arrive: `${s.date === p.date ? '' : `${dayLabel(s.date)}, `}arrive ${clock(s.arriveMs, s.i)}` }] : [];
    });
    const last = slots[slots.length - 1];
    const sunset = sunDay(last.date, end.lat, end.lng).sunset;
    const when = `${clock(last.arriveMs!, last.i)}${last.date === p.date ? '' : ` on ${dayLabel(last.date)}`}`;
    return {
      picks,
      rows,
      summary: `${picks.length === 1 ? '1 stop uses' : `${picks.length} stops use`} ${fmtMin(result.extraDriveMin + visit)} of your ${fmtMin(spare)}`,
      detail: `${result.extraDriveMin >= 1 ? `${fmtMin(result.extraDriveMin)} more on the road` : 'No extra drive'} · ${fmtMin(visit)} at stops`,
      end: `${trip.destination ? `You reach ${end.name}` : `Back at ${end.name}`} at ${when}.${sunset === null ? '' : ` Sunset there is ${clock(sunset, last.i)}.`}`,
    };
  }

  async function add(picks: Discovery[]) {
    setAdding(true);
    try { await onAdd(picks); setFound(null); setSeen([]); }
    finally { setAdding(false); }
  }

  const today = todayHere();
  return (
    <Box>
      <T v="small" c={color.inkSoft}>Say how long you have. We pick places {trip.route ? 'near your route' : 'near your start'} that fit, in daylight.</T>
      <Stepper label="Spare" value={fmtMin(spare)} less="30 minutes less" more="30 minutes more" noLess={spare <= STEP} noMore={spare >= MAX_SPARE}
        onLess={() => setSpare(spare - STEP)} onMore={() => setSpare(spare + STEP)} />
      <Stepper label="Day" value={dayLabel(plan.date)} less="Earlier day" more="Later day" noLess={plan.date <= today}
        onLess={() => change({ ...plan, date: addDays(plan.date, -1) })} onMore={() => change({ ...plan, date: addDays(plan.date, 1) })} />
      <Stepper label="Leave at" value={clockMin(plan.startMin)} less="30 minutes earlier" more="30 minutes later" noLess={plan.startMin <= 0}
        onLess={() => change({ date: plan.date, startMin: Math.max(0, Math.ceil(plan.startMin / 30) * 30 - 30) })}
        onMore={() => change({ date: plan.date, startMin: Math.min(23 * 60 + 30, Math.floor(plan.startMin / 30) * 30 + 30) })} />

      {!shown?.picks ? <Button label="Find stops" icon="sparkles-outline" loading={busy} onPress={() => { setSeen([]); find(plan, []); }} /> : null}
      {shown?.message ? <View accessibilityLiveRegion="polite"><T v="small" c={color.sandDeep}>{shown.message}</T></View> : null}

      {shown?.picks ? (
        <View style={{ gap: space.sm }}>
          <View accessibilityLiveRegion="polite">
            <T v="bodyStrong">{shown.summary}</T>
            <T v="micro" c={color.inkSoft}>{shown.detail}</T>
          </View>
          {shown.rows!.map(({ d, arrive }) => (
            <View key={d.placeId} style={{ flexDirection: 'row', gap: space.md, alignItems: 'center', backgroundColor: color.white, borderRadius: radius.md, padding: space.sm }}>
              <Photo uri={d.imageUrl} label={d.name} style={{ width: 52, height: 52, borderRadius: 12 }} />
              <View style={{ flex: 1, gap: 2 }}>
                <T v="bodyStrong" numberOfLines={2}>{d.name}</T>
                <T v="micro" c={color.inkSoft}>{d.categoryLabel} · ~{fmtMin(d.visitMin)} there</T>
                <T v="micro" c={color.inkSoft}>{arrive.charAt(0).toUpperCase() + arrive.slice(1)}</T>
              </View>
            </View>
          ))}
          <T v="micro" c={color.inkSoft}>{shown.end}</T>
          <Button label={shown.picks.length === 1 ? 'Add this stop' : `Add ${shown.picks.length} stops`} icon="add" loading={adding} onPress={() => add(shown.picks!)} />
          <Button v="ghost" small label="Try another mix" icon="shuffle-outline" loading={busy}
            onPress={() => { const next = [...seen, ...shown.picks!.map((x) => x.placeId)]; setSeen(next); find(plan, next); }} />
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', gap: 6 }}>
        <Icon name="information-circle-outline" size={14} color={color.gray} />
        <T v="micro" c={color.gray} style={{ flex: 1 }}>Times are estimates, without traffic. Opening hours are not checked.</T>
      </View>
    </Box>
  );
}

function Box({ children }: { children: React.ReactNode }) {
  return (
    <View style={{ marginHorizontal: space.xl, backgroundColor: color.tile, borderRadius: radius.lg, padding: space.md, gap: space.sm }}>
      <T v="h3">Got time to spare?</T>
      {children}
    </View>
  );
}
