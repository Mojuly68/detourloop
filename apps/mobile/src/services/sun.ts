// Sunrise, sunset and golden hour, worked out on the device (no service, works offline).
// Standard solar position formulae (mean anomaly → ecliptic longitude → declination → hour angle);
// good to a minute or two away from the poles. Checked against Open-Meteo's sunrise and sunset.

const RAD = Math.PI / 180;
const DAY = 86400000;
const J1970 = 2440588;
const J2000 = 2451545;
const J0 = 0.0009;
const TILT = RAD * 23.4397;

const fromJulian = (j: number) => (j + 0.5 - J1970) * DAY;

export interface SunDay {
  /** All in UTC milliseconds. Null when the sun never crosses that height on that day. */
  sunrise: number | null;
  sunset: number | null;
  /** Evening golden hour: the sun between 6° above and 4° below the horizon. */
  eveningStart: number | null;
  eveningEnd: number | null;
  /** Morning golden hour: the same band on the way up. */
  morningStart: number | null;
  morningEnd: number | null;
}

/** The sun on a local calendar date ("YYYY-MM-DD") at a place. */
export function sunDay(date: string, lat: number, lng: number): SunDay {
  const lw = RAD * -lng;
  const phi = RAD * lat;
  // Local noon, so the day that comes out is the day that was asked for.
  const noon = Date.parse(date + 'T12:00:00Z') - (lng / 15) * 3600000;
  const d = noon / DAY - 0.5 + J1970 - J2000;
  const n = Math.round(d - J0 - lw / (2 * Math.PI));
  const transit = J0 + lw / (2 * Math.PI) + n;
  const M = RAD * (357.5291 + 0.98560028 * transit);
  const C = RAD * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M));
  const L = M + C + RAD * 102.9372 + Math.PI;
  const dec = Math.asin(Math.sin(L) * Math.sin(TILT));
  const solarTime = (ds: number) => J2000 + ds + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L);
  const noonJ = solarTime(transit);

  /** Rising and setting times for the sun at `deg` degrees above the horizon. */
  const at = (deg: number): [number | null, number | null] => {
    const cos = (Math.sin(RAD * deg) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec));
    if (cos < -1 || cos > 1) return [null, null];
    const set = solarTime(J0 + (Math.acos(cos) + lw) / (2 * Math.PI) + n);
    return [fromJulian(noonJ - (set - noonJ)), fromJulian(set)];
  };

  const [sunrise, sunset] = at(-0.833);
  const [upHigh, downHigh] = at(6);
  const [upLow, downLow] = at(-4);
  return { sunrise, sunset, eveningStart: downHigh, eveningEnd: downLow, morningStart: upLow, morningEnd: upHigh };
}
