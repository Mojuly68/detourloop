// The hourly forecast at a place, for "what will it be like when I get there". Real Open-Meteo values
// or nothing: past its 16 days, offline, or on an older server the app shows no weather.
import { isCloud } from './config';
import { callFunction, supabase } from './supabase';
import { xfetch } from './http';

export interface Forecast {
  /** IANA zone of the place, so times show in its local time. */
  tz?: string;
  offsetS?: number;
  hours?: { time: number[]; tempC: number[]; rain: (number | null)[]; code: number[]; cloud: number[] };
}

export interface Hour { tempC: number; rainPct: number | null; code: number; cloudPct: number; }

const HOURLY = 'temperature_2m,precipitation_probability,weather_code,cloud_cover';
const FRESH_MS = 60 * 60 * 1000;
const cache = new Map<string, { at: number; asked: Promise<Forecast> }>();

async function load(lat: number, lng: number): Promise<Forecast> {
  let j: any;
  // Shipped apps go through the `weather` Edge Function, which holds the Open-Meteo commercial key.
  if (isCloud && supabase) j = await callFunction('weather', { lat, lng, hourly: true });
  else {
    const r = await xfetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&hourly=${HOURLY}&timezone=auto&timeformat=unixtime&forecast_days=16`);
    if (!r.ok) throw new Error('Forecast unavailable');
    j = await r.json();
  }
  const h = j?.hourly;
  const ok = Array.isArray(h?.time) && typeof h.time[0] === 'number';
  return {
    tz: typeof j?.timezone === 'string' ? j.timezone : undefined,
    offsetS: typeof j?.utc_offset_seconds === 'number' ? j.utc_offset_seconds : undefined,
    hours: ok ? { time: h.time, tempC: h.temperature_2m, rain: h.precipitation_probability, code: h.weather_code, cloud: h.cloud_cover } : undefined,
  };
}

export function getForecast(lat: number, lng: number): Promise<Forecast> {
  const key = `${lat.toFixed(2)},${lng.toFixed(2)}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < FRESH_MS) return hit.asked;
  const asked = load(lat, lng);
  cache.set(key, { at: Date.now(), asked });
  asked.catch(() => cache.delete(key));
  return asked;
}

/** The forecast for the hour nearest `ms`, or null when it does not reach that far. */
export function hourAt(f: Forecast | undefined, ms: number): Hour | null {
  const h = f?.hours;
  if (!h) return null;
  const at = Math.round((ms / 1000 - h.time[0]) / 3600);
  if (at < 0 || at >= h.time.length || Math.abs(h.time[at] - ms / 1000) > 3600) return null;
  const tempC = h.tempC?.[at], code = h.code?.[at], cloud = h.cloud?.[at];
  if (typeof tempC !== 'number' || typeof code !== 'number' || typeof cloud !== 'number') return null;
  return { tempC, code, cloudPct: Math.round(cloud), rainPct: typeof h.rain?.[at] === 'number' ? Math.round(h.rain[at]!) : null };
}
