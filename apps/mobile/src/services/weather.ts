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

const dayCache = new Map<string, DayWeather | null>();

function kindOf(code: number): DayWeather['kind'] {
  if ([95, 96, 99].includes(code)) return 'storm';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'snow';
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'rain';
  if ([45, 48].includes(code)) return 'fog';
  if ([2, 3].includes(code)) return 'cloud';
  return 'clear';
}

/** Weather on `date` (YYYY-MM-DD, today or earlier). Null when it cannot be looked up: never guessed. */
export async function getWeatherOn(lat: number, lng: number, date: string): Promise<DayWeather | null> {
  const key = `${lat.toFixed(1)},${lng.toFixed(1)},${date}`;
  if (dayCache.has(key)) return dayCache.get(key)!;
  let out: DayWeather | null = null;
  try {
    let j: any;
    if (isCloud && supabase) j = await callFunction('weather', { lat, lng, date });
    else {
      // Local development only (no backend): the free non-commercial endpoint.
      const age = (Date.now() - Date.parse(date + 'T00:00:00Z')) / 86400000;
      const host = age > 80 ? 'archive-api.open-meteo.com/v1/archive' : 'api.open-meteo.com/v1/forecast';
      const r = await xfetch(`https://${host}?latitude=${lat}&longitude=${lng}&start_date=${date}&end_date=${date}&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`);
      if (!r.ok) throw new Error('Weather unavailable');
      j = await r.json();
    }
    // An older server ignores `date` and answers with today's weather; only accept a real daily answer.
    const code = j?.daily?.weather_code?.[0];
    const max = j?.daily?.temperature_2m_max?.[0];
    const min = j?.daily?.temperature_2m_min?.[0];
    if (typeof code === 'number' && typeof max === 'number' && typeof min === 'number' && j?.daily?.time?.[0] === date) {
      out = { code, maxC: Math.round(max), minC: Math.round(min), label: LABEL.find(([c]) => c.includes(code))?.[1] ?? 'Weather', kind: kindOf(code) };
    }
  } catch { out = null; }
  dayCache.set(key, out);
  return out;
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
