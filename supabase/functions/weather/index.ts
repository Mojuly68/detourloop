// DetourLoop — weather proxy (Deno, Supabase).
// Keeps the Open-Meteo commercial API key on the server; the app never sees it.
//
// POST /functions/v1/weather   { lat: number, lng: number }
// Auth: the caller's Supabase JWT. Returns the same JSON Open-Meteo returns for the fields the app uses.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const KEY = Deno.env.get("OPEN_METEO_API_KEY");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json", ...extra } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (!KEY) return json({ error: "weather_not_configured" }, 503);

  const admin = createClient(SUPABASE_URL, SERVICE_KEY);
  const jwt = req.headers.get("Authorization")?.replace("Bearer ", "") ?? "";
  const { data: userData, error: authErr } = await admin.auth.getUser(jwt);
  if (authErr || !userData.user) return json({ error: "unauthorized" }, 401);

  let body: { lat?: number; lng?: number; date?: string };
  try { body = await req.json(); } catch { return json({ error: "bad_json" }, 400); }
  const lat = Number(body.lat), lng = Number(body.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return json({ error: "bad_coordinates" }, 400);

  // Optional { date: "YYYY-MM-DD" }: the weather that day (TravelReplay effects). Recent days come from the
  // forecast service's past days, older ones from the historical archive. Past dates only.
  if (body.date !== undefined) {
    const date = String(body.date);
    const t = Date.parse(date + "T00:00:00Z");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(t)) return json({ error: "bad_date" }, 400);
    const ageDays = (Date.now() - t) / 86400000;
    if (ageDays < 0 || ageDays > 365 * 80) return json({ error: "date_out_of_range" }, 400);
    const host = ageDays > 80 ? "customer-archive-api.open-meteo.com/v1/archive" : "customer-api.open-meteo.com/v1/forecast";
    const dayUrl = `https://${host}?latitude=${lat.toFixed(2)}&longitude=${lng.toFixed(2)}&start_date=${date}&end_date=${date}` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto&apikey=${encodeURIComponent(KEY)}`;
    const dres = await fetch(dayUrl);
    if (!dres.ok) { console.error("open_meteo_day_error", dres.status); return json({ error: "weather_upstream_error" }, 502); }
    return json(await dres.json(), 200, { "Cache-Control": "private, max-age=86400" });
  }

  // Two decimals (about 1 km) is plenty for current weather and lets Open-Meteo's own caching help.
  const url = `https://customer-api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(2)}&longitude=${lng.toFixed(2)}` +
    `&current=temperature_2m,weather_code,wind_speed_10m,is_day&daily=sunset&timezone=auto&forecast_days=1&apikey=${encodeURIComponent(KEY)}`;
  const res = await fetch(url);
  if (!res.ok) {
    console.error("open_meteo_error", res.status);
    return json({ error: "weather_upstream_error" }, 502);
  }
  return json(await res.json(), 200, { "Cache-Control": "private, max-age=600" });
});
