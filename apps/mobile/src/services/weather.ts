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
