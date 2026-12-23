import AsyncStorage from '@react-native-async-storage/async-storage';
import { xfetch } from './http';
import { isCloud } from './config';
import { callFunction, supabase } from './supabase';
// Current weather from Open-Meteo (commercial plan, CC BY 4.0 attribution shown in Credits).
export interface Weather {
  tempC: number;
  code: number;
  label: string;
  icon: string;
  windKmh: number;
  isDay: boolean;
  sunset?: string;
}

const LABEL: [number[], string, string][] = [
  [[0], 'Clear', 'sunny-outline'],
  [[1, 2], 'Partly cloudy', 'partly-sunny-outline'],
  [[3], 'Overcast', 'cloudy-outline'],
  [[45, 48], 'Fog', 'cloudy-outline'],
  [[51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82], 'Rain', 'rainy-outline'],
  [[71, 73, 75, 77, 85, 86], 'Snow', 'snow-outline'],
  [[95, 96, 99], 'Thunderstorm', 'thunderstorm-outline'],
];

/** Words and an icon for a WMO weather code. */
export function describeCode(code: number): { label: string; icon: string } {
  const hit = LABEL.find(([codes]) => codes.includes(code));
  return { label: hit?.[1] ?? 'Weather', icon: hit?.[2] ?? 'partly-sunny-outline' };
}

// Shipped apps go through the `weather` Edge Function, which holds the Open-Meteo commercial key.
// Only local development without a backend uses the free non-commercial endpoint.
async function fetchForecast(lat: number, lng: number): Promise<any> {
  if (isCloud && supabase) return callFunction('weather', { lat, lng });
  const r = await xfetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,weather_code,wind_speed_10m,is_day&daily=sunset&timezone=auto&forecast_days=1`,
  );
  if (!r.ok) throw new Error('Weather unavailable');
  return r.json();
}

/** The weather on a past day at a place (TravelReplay effects). */
export interface DayWeather {
  code: number;
  label: string;
  maxC: number;
  minC: number;
  kind: 'clear' | 'cloud' | 'fog' | 'rain' | 'snow' | 'storm';
}

const dayCache = new Map<string, Promise<DayWeather | null>>();

function kindOf(code: number): DayWeather['kind'] {
  if ([95, 96, 99].includes(code)) return 'storm';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'snow';
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'rain';
  if ([45, 48].includes(code)) return 'fog';
  if ([2, 3].includes(code)) return 'cloud';
  return 'clear';
}

// A past day can only be looked up for a few weeks (the paid Open-Meteo forecast service had about 45-60
// days of it on 22 Dec 2026), so the answer for a finished day is kept on this device, filed under its trip.
type Kept = Record<string, Record<string, [code: number, maxC: number, minC: number]>>;
const KEPT = 'detour.weather';
let kept: Promise<Kept> | null = null;
const loadKept = () => (kept ??= AsyncStorage.getItem(KEPT).then((s): Kept => (s ? JSON.parse(s) : {})).catch((): Kept => ({})));
const writeKept = async () => { try { await AsyncStorage.setItem(KEPT, JSON.stringify(await loadKept())); } catch {} };

// So that a lookup still running cannot write back what was just deleted.
let cleared = 0;
const deleted = new Set<string>();

/** Deletes the kept weather of one trip, or of all trips. */
export async function forgetWeather(tripId?: string): Promise<void> {
  if (tripId) deleted.add(tripId); else cleared++;
  const all = await loadKept();
  for (const id of tripId ? [tripId] : Object.keys(all)) delete all[id];
  await writeKept();
}

export const weatherSpotKey = (lat: number, lng: number, date: string) => `${lat.toFixed(1)},${lng.toFixed(1)},${date}`;

const daysAgo = (date: string) => (Date.now() - Date.parse(date + 'T00:00:00Z')) / 86400000;

/** Whether the weather server answers anything for this day (the `weather` function stops at 92 days back). */
export const canLookUp = (date: string) => { const age = daysAgo(date); return age >= 0 && age < 93; };

const dayWeather = (code: number, maxC: number, minC: number): DayWeather => ({ code, maxC, minC, label: LABEL.find(([c]) => c.includes(code))?.[1] ?? 'Weather', kind: kindOf(code) });

/** Null when the service has no values for that day; throws when it could not be asked. */
async function lookUp(lat: number, lng: number, date: string): Promise<DayWeather | null> {
  let j: any;
  if (isCloud && supabase) j = await callFunction('weather', { lat, lng, date });
  else {
    // Local development only (no backend): the free non-commercial endpoint.
    const host = daysAgo(date) > 80 ? 'archive-api.open-meteo.com/v1/archive' : 'api.open-meteo.com/v1/forecast';
    const r = await xfetch(`https://${host}?latitude=${lat}&longitude=${lng}&start_date=${date}&end_date=${date}&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`);
    if (!r.ok) throw new Error('Weather unavailable');
    j = await r.json();
  }
  // An older server ignores `date` and answers with today's weather; only accept a real daily answer.
  const code = j?.daily?.weather_code?.[0];
  const max = j?.daily?.temperature_2m_max?.[0];
  const min = j?.daily?.temperature_2m_min?.[0];
  if (typeof code !== 'number' || typeof max !== 'number' || typeof min !== 'number' || j?.daily?.time?.[0] !== date) return null;
  return dayWeather(code, Math.round(max), Math.round(min));
}

/** Weather on `date` (YYYY-MM-DD, today or earlier). Null when it cannot be looked up: never guessed. */
export async function getWeatherOn(lat: number, lng: number, date: string, tripId: string): Promise<DayWeather | null> {
  const key = weatherSpotKey(lat, lng, date);
  const at = cleared;
  const all = await loadKept();
  const saved = all[tripId]?.[key];
  if (saved) return dayWeather(...saved);
  let asked = dayCache.get(key);
  if (!asked) {
    asked = lookUp(lat, lng, date);
    dayCache.set(key, asked);
    asked.catch(() => dayCache.delete(key)); // a failed request is tried again next time
  }
  const w = await asked.catch(() => null);
  // Today and yesterday can still be running somewhere, so they are not kept yet.
  if (w && daysAgo(date) >= 2 && at === cleared && !deleted.has(tripId)) {
    (all[tripId] ??= {})[key] = [w.code, w.maxC, w.minC];
    await writeKept();
  }
  return w;
}

export async function getWeather(lat: number, lng: number): Promise<Weather> {
  const j = await fetchForecast(lat, lng);
  const code = j.current.weather_code as number;
  const hit = LABEL.find(([codes]) => codes.includes(code));
  return {
    tempC: Math.round(j.current.temperature_2m),
    code,
    label: hit?.[1] ?? 'Weather',
    icon: hit?.[2] ?? 'partly-sunny-outline',
    windKmh: Math.round(j.current.wind_speed_10m),
    isDay: j.current.is_day === 1,
    sunset: j.daily?.sunset?.[0]?.slice(11, 16),
  };
}
