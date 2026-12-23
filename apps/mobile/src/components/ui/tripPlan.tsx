// The day and leave time chosen for a trip, shared by "Light & sky" and the spare-time picker.
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Trip } from '@/data/types';
import { color, space } from '@/theme/tokens';
import { Icon, Press, T } from '@/components/ui/primitives';
import { addDays, localParts } from '@/services/schedule';

const KEY = 'detour.light';
const DEFAULT_START = 9 * 60;
const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export interface Plan { date: string; startMin: number; /** Point the start time is worked out for. */ anchor?: string; }

export const phoneOffset = (ms: number) => -new Date(ms).getTimezoneOffset() * 60;
export const todayHere = () => localParts(Date.now(), phoneOffset(Date.now())).date;
export const clockMin = (min: number) => `${Math.floor(min / 60) % 12 || 12}:${String(min % 60).padStart(2, '0')} ${min < 12 * 60 ? 'AM' : 'PM'}`;
export const dayLabel = (date: string) => { const d = new Date(date + 'T00:00:00Z'); return `${WEEK[d.getUTCDay()]}, ${MONTH[d.getUTCMonth()]} ${d.getUTCDate()}`; };

function defaultPlan(trip: Trip): Plan {
  const now = localParts(Date.now(), phoneOffset(Date.now()));
  const date = trip.startDate && trip.startDate >= now.date ? trip.startDate : now.min < DEFAULT_START ? now.date : addDays(now.date, 1);
  return { date, startMin: DEFAULT_START };
}

/** The saved plan for this trip (null while it loads) and a way to change it. */
export function useTripPlan(trip: Trip) {
  const [plan, setPlan] = useState<Plan | null>(null);

  useEffect(() => {
    let live = true;
    AsyncStorage.getItem(KEY).then((s) => {
      const kept: Plan | undefined = s ? JSON.parse(s)[trip.id] : undefined;
      if (live) setPlan(kept && kept.date >= todayHere() ? kept : defaultPlan(trip));
    }).catch(() => live && setPlan(defaultPlan(trip)));
    return () => { live = false; };
  }, [trip.id]); // eslint-disable-line react-hooks/exhaustive-deps

  function change(next: Plan) {
    setPlan(next);
    AsyncStorage.getItem(KEY)
      .then((s) => AsyncStorage.setItem(KEY, JSON.stringify({ ...(s ? JSON.parse(s) : {}), [trip.id]: next })))
      .catch(() => {});
  }

  return [plan, change] as const;
}

export function Stepper({ label, value, less, more, onLess, onMore, noLess, noMore }: { label: string; value: string; less: string; more: string; onLess: () => void; onMore: () => void; noLess?: boolean; noMore?: boolean }) {
  const button = (icon: string, name: string, onPress: () => void, off?: boolean) => (
    <Press onPress={off ? undefined : onPress} accessibilityLabel={name} accessibilityState={{ disabled: !!off }}
      style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: color.white, alignItems: 'center', justifyContent: 'center', opacity: off ? 0.35 : 1 }}>
      <Icon name={icon} size={18} color={color.ocean} />
    </Press>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
      <T v="small" c={color.inkSoft} style={{ width: 64 }}>{label}</T>
      {button('remove', less, onLess, noLess)}
      <T v="bodyStrong" style={{ flex: 1, textAlign: 'center' }} numberOfLines={1}>{value}</T>
      {button('add', more, onMore, noMore)}
    </View>
  );
}
