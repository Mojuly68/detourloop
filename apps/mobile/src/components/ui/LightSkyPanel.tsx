// "Light & sky" on the trip page: when you reach each stop, what the sky will be doing then, and when to
// set off to arrive as golden hour starts. Times are estimates; weather shows only where a forecast exists.
import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import type { Trip } from '@/data/types';
import { useStore } from '@/state/store';
import { color, radius, space } from '@/theme/tokens';
import { Button, Icon, Press, T } from '@/components/ui/primitives';
import { Stepper, clockMin, dayLabel, phoneOffset, todayHere, useTripPlan } from '@/components/ui/tripPlan';
import { getForecast, hourAt, type Forecast } from '@/services/forecast';
import { describeCode } from '@/services/weather';
import { sunDay, type SunDay } from '@/services/sun';
import { addDays, buildSchedule, legSeconds, localParts, startFor, zoneOffset, type Slot } from '@/services/schedule';
import { hasEntitlement } from '@/services/subscriptions';
import { fmtTemp } from '@/services/units';
import { fmtMin } from '@/services/geo';

interface Point { key: string; dot: string; name: string; lat: number; lng: number; visitMin: number; }

/** How the visit lines up with the light. */
function lightOf(sun: SunDay, from: number, to: number): { text: string; golden: boolean } | null {
  const overlaps = (a: number | null, b: number | null) => a !== null && b !== null && from < b && to > a;
  if (overlaps(sun.eveningStart, sun.eveningEnd)) return { text: 'You are there for golden hour', golden: true };
  if (overlaps(sun.morningStart, sun.morningEnd)) return { text: 'You are there for morning golden hour', golden: true };
  if (sun.eveningEnd !== null && from >= sun.eveningEnd) return { text: 'Dark when you arrive', golden: false };
  if (sun.morningStart !== null && to <= sun.morningStart) return { text: 'Still dark while you are there', golden: false };
  return null;
}

export function LightSkyPanel({ trip }: { trip: Trip }) {
  const { profile } = useStore();
  const [plan, change] = useTripPlan(trip);
  const [skies, setSkies] = useState<Record<string, Forecast | 'failed'>>({});
  const entitled = hasEntitlement(profile, 'light_planner');

  const points = useMemo<Point[]>(() => {
    const stops = trip.stops.filter((s) => s.status !== 'skipped');
    return [
      { key: 'origin', dot: 'A', name: trip.origin.name, lat: trip.origin.lat, lng: trip.origin.lng, visitMin: 0 },
      ...stops.map((s, i) => ({ key: s.id, dot: String(i + 1), name: s.name, lat: s.lat, lng: s.lng, visitMin: s.visitMin ?? 0 })),
      ...(trip.destination ? [{ key: 'destination', dot: 'B', name: trip.destination.name, lat: trip.destination.lat, lng: trip.destination.lng, visitMin: 0 }] : []),
    ].slice(0, 25); // the same cap as the route
  }, [trip.origin, trip.stops, trip.destination]);
  const legS = useMemo(() => legSeconds(trip.route, points), [trip.route, points]);

  const spots = points.map((p) => `${p.key}:${p.lat},${p.lng}`).join('|');
  useEffect(() => {
    if (!entitled) return;
    let live = true;
    points.forEach((p) => {
      getForecast(p.lat, p.lng)
        .then((f) => live && setSkies((s) => ({ ...s, [p.key]: f })))
        .catch(() => live && setSkies((s) => ({ ...s, [p.key]: 'failed' })));
    });
    return () => { live = false; };
  }, [spots, entitled]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!entitled) {
    return (
      <View style={{ paddingHorizontal: space.xl, gap: space.md }}>
        <T v="h3">Golden hour and weather for every stop</T>
        <T v="small" c={color.inkSoft}>See when you will arrive, what the sky will be doing, and when to set off to catch the light. Part of DetourLoop Plus.</T>
        <Button label="See Plus" icon="sunny-outline" onPress={() => router.push('/paywall')} style={{ alignSelf: 'flex-start' }} />
      </View>
    );
  }
  if (!plan) return null;
  if (!legS) {
    return (
      <View style={{ paddingHorizontal: space.xl }}>
        <T v="small" c={color.inkSoft}>There is no route for these stops yet, so arrival times can't be worked out. Add or move a stop to work the route out again.</T>
      </View>
    );
  }

  const skyOf = (i: number) => { const s = skies[points[i].key] ?? skies.origin; return s === 'failed' ? undefined : s; };
  const offset = (i: number, ms: number) => { const s = skyOf(i); return zoneOffset(ms, s?.tz, s?.offsetS ?? phoneOffset(ms)); };
  const sunAt = (i: number, date: string) => sunDay(date, points[i].lat, points[i].lng);

  // With a chosen stop, the start time follows its golden hour (it moves with the date).
  const anchorI = plan.anchor ? points.findIndex((p) => p.key === plan.anchor) : -1;
  const target = anchorI > 0 ? sunAt(anchorI, plan.date).eveningStart : null;
  const timed = target === null ? null : startFor({ targetMs: target, i: anchorI, points, legS, date: plan.date, offset });
  const startMin = timed ?? plan.startMin;
  const slots = buildSchedule({ points, legS, date: plan.date, startMin, offset, straightTo: timed === null ? 0 : anchorI });

  const today = todayHere();
  const allAsked = points.every((p) => skies[p.key] !== undefined);
  const anyWeather = slots.some((s) => hourAt(skyOf(s.i), (s.arriveMs ?? s.departMs)!));
  const noWeather = !allAsked ? 'Getting the forecast…'
    : anyWeather ? null
    : points.every((p) => skies[p.key] === 'failed') ? "Couldn't load the forecast. Sun times still work."
    : plan.date > addDays(today, 15) ? 'The forecast reaches 16 days ahead. Weather shows here closer to the day.'
    : 'No forecast is available right now. Sun times still work.';
  const zonesKnown = points.every((_, i) => skyOf(i)?.tz);
  const clock = (ms: number, i: number) => clockMin(localParts(ms, offset(i, ms)).min);
  const days = slots[slots.length - 1].day;

  const rows: React.ReactNode[] = [];
  let shownDay = 0;
  slots.forEach((slot: Slot) => {
    const p = points[slot.i];
    const at = slot.arriveMs ?? slot.departMs ?? Date.parse(plan.date + 'T12:00:00Z');
    const leave = slot.departMs;
    const sun = sunAt(slot.i, localParts(at, offset(slot.i, at)).date);
    const hour = hourAt(skyOf(slot.i), at);
    const light = slot.i === 0 ? null : lightOf(sun, at, at + Math.max(p.visitMin, 15) * 60000);
    const on = timed !== null && slot.i === anchorI;
    if (days > 1 && slot.day !== shownDay) {
      shownDay = slot.day;
      rows.push(<T key={`day${slot.day}`} v="kicker" c={color.sandDeep} style={{ marginBottom: space.sm }}>Day {slot.day} · {dayLabel(slot.date)}</T>);
    }
    const when = slot.i === 0
      ? (leave === undefined ? 'Start' : slot.overnight ? `Leave the next day at ${clock(leave, slot.i)}` : `Leave ${clock(leave, slot.i)}`)
      : `Arrive ${clock(at, slot.i)}${p.visitMin ? ` · ~${fmtMin(p.visitMin)} there` : ''}`;
    rows.push(
      <View key={p.key} style={{ flexDirection: 'row', gap: space.md }}>
        <View style={{ alignItems: 'center', width: 32 }}>
          <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: p.dot === 'A' ? color.charcoal : p.dot === 'B' ? color.teal : color.ocean, alignItems: 'center', justifyContent: 'center' }}><T v="label" c={color.white}>{p.dot}</T></View>
          {slot.i < points.length - 1 ? <View style={{ flex: 1, width: 2, backgroundColor: color.cream, minHeight: 16 }} /> : null}
        </View>
        <View style={{ flex: 1, paddingBottom: space.lg, gap: 3 }}>
          <T v="bodyStrong" numberOfLines={2}>{p.name}</T>
          <T v="small">{when}</T>
          {hour ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Icon name={describeCode(hour.code).icon} size={15} color={color.teal} />
              <T v="micro" c={color.inkSoft} style={{ flex: 1 }}>{fmtTemp(hour.tempC)} · {describeCode(hour.code).label}{hour.rainPct !== null ? ` · ${hour.rainPct}% rain` : ''} · {hour.cloudPct}% cloud</T>
            </View>
          ) : null}
          <T v="micro" c={color.inkSoft}>
            {sun.sunset === null ? 'No sunset here that day' : `Sunset ${clock(sun.sunset, slot.i)}`}
            {sun.eveningStart !== null && sun.eveningEnd !== null ? ` · golden hour ${clock(sun.eveningStart, slot.i)} to ${clock(sun.eveningEnd, slot.i)}` : ''}
          </T>
          {light ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: light.golden ? 'rgba(255,184,77,0.28)' : color.tile }}>
              <Icon name={light.golden ? 'sunny' : 'moon-outline'} size={13} color={color.ink} />
              <T v="micro">{light.text}</T>
            </View>
          ) : null}
          {slot.overnight && slot.i > 0 && leave !== undefined ? <T v="micro" c={color.inkSoft}>Leave the next day at {clock(leave, slot.i)}</T> : null}
          {slot.i > 0 && sun.eveningStart !== null ? (
            <Press onPress={() => change(on ? { date: plan.date, startMin } : { ...plan, anchor: p.key })} accessibilityState={{ selected: on }}
              accessibilityLabel={on ? `Stop timing the trip for golden hour at ${p.name}` : `Set off in time to reach ${p.name} at golden hour`}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, alignSelf: 'flex-start', paddingHorizontal: 12, borderRadius: radius.pill, backgroundColor: on ? color.ocean : color.cream }}>
              <Icon name={on ? 'checkmark' : 'time-outline'} size={15} color={on ? color.white : color.sandDeep} />
              <T v="micro" c={on ? color.white : color.sandDeep}>{on ? 'Timed for golden hour' : 'Be here at golden hour'}</T>
            </Press>
          ) : null}
        </View>
      </View>,
    );
  });

  return (
    <View style={{ paddingHorizontal: space.xl }}>
      <View style={{ backgroundColor: color.tile, borderRadius: radius.lg, padding: space.md, gap: space.sm, marginBottom: space.lg }}>
        {timed !== null && target !== null ? (
          <T v="bodyStrong">Leave at {clockMin(timed)} to reach {points[anchorI].name} at {clock(slots[anchorI].arriveMs!, anchorI)}. Golden hour starts there at {clock(target, anchorI)}.</T>
        ) : anchorI > 0 ? (
          <T v="small" c={color.sandDeep}>{points[anchorI].name} is too far to reach by golden hour in one day. Times below use your own start time.</T>
        ) : null}
        <Stepper label="Day" value={dayLabel(plan.date)} less="Earlier day" more="Later day" noLess={plan.date <= today}
          onLess={() => change({ ...plan, date: addDays(plan.date, -1) })} onMore={() => change({ ...plan, date: addDays(plan.date, 1) })} />
        <Stepper label="Leave at" value={clockMin(startMin)} less="30 minutes earlier" more="30 minutes later" noLess={startMin <= 0}
          onLess={() => change({ date: plan.date, startMin: Math.max(0, Math.ceil(startMin / 30) * 30 - 30) })}
          onMore={() => change({ date: plan.date, startMin: Math.min(23 * 60 + 30, Math.floor(startMin / 30) * 30 + 30) })} />
      </View>
      {noWeather ? <T v="micro" c={color.inkSoft} style={{ marginBottom: space.md }}>{noWeather}</T> : null}
      {rows}
      <T v="micro" c={color.gray}>
        Arrival times are estimates from drive and visit times, without traffic or breaks. A drive that would end after 9 PM moves to the next day. Sun times are calculated on your phone{anyWeather ? '; forecast by Open-Meteo' : ''}.
        {zonesKnown ? ' Times are local to each place.' : " Times use your phone's time zone."}
      </T>
    </View>
  );
}
