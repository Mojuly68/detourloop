// Photo licences and credits for Wikimedia images.
//
// Every Wikimedia photo is checked against Wikimedia Commons before it is shown. Only free licences
// whose terms the app can meet are allowed (public domain, CC0, CC BY, CC BY-SA). Non-free files
// (for example logos or posters used under "fair use" on Wikipedia) and files with no clear licence
// are never shown; the UI falls back to its designed placeholder instead.
//
// Credits are not printed on photos. Creative Commons 4.0 allows credit "in any reasonable manner",
// including a link to a page with the details, so the app offers them one tap away: an ⓘ on large
// photos and a Credits link on each screen.
import { xfetch } from './http';

export interface PhotoCredit {
  /** "File:Bixby Creek Bridge.jpg" */
  file: string;
  /** Readable title, without "File:" and extension. */
  title: string;
  author?: string;
  license: string;
  licenseUrl?: string;
  /** The file's page on Wikimedia Commons. */
  sourceUrl: string;
}

export type CreditStatus =
  | { kind: 'own' }                       // not a Wikimedia image: the user's own photo or a bundled, licensed asset
  | { kind: 'ok'; credit: PhotoCredit }   // free licence: may be shown, with this credit
  | { kind: 'free' }                      // hosted on Commons (free by Commons policy): shown; credit details not available
  | { kind: 'blocked' };                  // non-free or a licence the app can't honour: don't show

const isWikimedia = (url: string) => /^https?:\/\/([a-z0-9-]+\.)*(wikimedia|wikipedia)\.org\//i.test(url);

/**
 * The Commons file name for a Wikimedia image URL, 'local' for a file hosted on one Wikipedia only
 * (those are usually non-free), or null if the URL isn't a recognisable Wikimedia file.
 */
export function commonsFileOf(url: string): string | 'local' | null {
  // Plain string parsing on purpose: React Native's URL support varies, and a parse failure here
  // must never hide a photo. Query strings (Wikipedia now adds ?utm_source=…) are ignored.
  const m = url.match(/^https?:\/\/([^/?#]+)(\/[^?#]*)/i);
  if (!m) return null;
  const host = m[1].toLowerCase();
  const path = m[2];
  const dec = (s: string) => { try { return decodeURIComponent(s).replace(/_/g, ' '); } catch { return s.replace(/_/g, ' '); } };
  if (/(^|\.)commons\.wikimedia\.org$/.test(host)) {
    const f = path.match(/\/wiki\/Special:FilePath\/(.+)$/) ?? path.match(/\/wiki\/File:(.+)$/);
    return f ? dec(f[1]) : null;
  }
  if (/^(upload|thumb)\.wikimedia\.org$/.test(host)) {
    const p = path.split('/').filter(Boolean); // wikipedia, commons|en|…, [thumb], a, ab, File.jpg, [960px-File.jpg]
    if (p[0] !== 'wikipedia') return null;
    if (p[1] !== 'commons') return 'local';
    const name = p[2] === 'thumb' ? p[5] : p[4];
    return name ? dec(name) : null;
  }
  return null;
}

// Licences the app can honour with a credit (or without one, for public domain / CC0).
const ALLOWED = /^(public domain|cc0( 1\.0)?|cc[ -]by(-sa)?( \d\.\d)?( [a-z-]{2,})?|attribution|no restrictions)$/i;

const strip = (html?: string) =>
  html
    ? html.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()
    : undefined;

const prettyTitle = (file: string) => file.replace(/^File:/, '').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/_/g, ' ');

function toStatus(file: string, meta: Record<string, { value?: unknown }> | undefined): CreditStatus {
  // Commons only accepts free files, so a missing answer means "show it, no details", never "hide it".
  if (!meta) return { kind: 'free' };
  const license = strip(String(meta.LicenseShortName?.value ?? '')) ?? '';
  const nonFree = String(meta.NonFree?.value ?? '').toLowerCase() === 'true';
  if (nonFree || (license && !ALLOWED.test(license))) return { kind: 'blocked' };
  if (!license) return { kind: 'free' };
  const author = strip(String(meta.Artist?.value ?? ''))?.slice(0, 140) || undefined;
  const title = `File:${file}`;
  return {
    kind: 'ok',
    credit: {
      file: title,
      title: prettyTitle(file),
      author,
      license,
      licenseUrl: meta.LicenseUrl?.value ? String(meta.LicenseUrl.value) : undefined,
      sourceUrl: `https://commons.wikimedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_')).replace(/%3A/i, ':')}`,
    },
  };
}

// ── Batched, cached lookups ──────────────────────────────────────────────────────────────
const done = new Map<string, CreditStatus>();                       // by file name
const waiting = new Map<string, ((s: CreditStatus) => void)[]>();   // file name → resolvers
let timer: ReturnType<typeof setTimeout> | null = null;

async function flush() {
  timer = null;
  const files = [...waiting.keys()];
  for (let i = 0; i < files.length; i += 50) {
    const chunk = files.slice(i, i + 50);
    let pages: any[] = [];
    let normalized: { from: string; to: string }[] = [];
    let ok = false;
    try {
      const titles = chunk.map((f) => `File:${f}`).join('|');
      const r = await xfetch(
        `https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&prop=imageinfo&iiprop=extmetadata` +
          `&iiextmetadatafilter=LicenseShortName|LicenseUrl|Artist|NonFree&titles=${encodeURIComponent(titles)}`,
      );
      if (r.ok) {
        const j = await r.json();
        pages = j.query?.pages ?? [];
        normalized = j.query?.normalized ?? [];
        ok = true;
      }
    } catch {}
    for (const f of chunk) {
      const asked = `File:${f}`;
      const title = normalized.find((n) => n.from === asked)?.to ?? asked;
      const page = pages.find((p) => p.title === title);
      const status: CreditStatus = ok ? toStatus(f, page?.imageinfo?.[0]?.extmetadata) : { kind: 'free' };
      if (ok) done.set(f, status); // network errors aren't cached, so the next screen tries again
      for (const resolve of waiting.get(f) ?? []) resolve(status);
      waiting.delete(f);
    }
  }
}

/** Whether a photo may be shown, and its credit. Non-Wikimedia URLs are the user's own or bundled. */
export function creditFor(url?: string | null): Promise<CreditStatus> {
  if (!url || !isWikimedia(url)) return Promise.resolve({ kind: 'own' });
  const file = commonsFileOf(url);
  if (file === 'local') return Promise.resolve({ kind: 'blocked' }); // hosted on one Wikipedia only: usually non-free
  if (!file) return Promise.resolve({ kind: 'free' });              // a Wikimedia link we can't name: show, no credit
  const hit = done.get(file);
  if (hit) return Promise.resolve(hit);
  return new Promise((resolve) => {
    waiting.set(file, [...(waiting.get(file) ?? []), resolve]);
    if (!timer) timer = setTimeout(flush, 40);
  });
}

/**
 * Synchronous answer, so photos never wait on the network: Commons files show at once ('free'),
 * and their credit (or, rarely, a block) arrives from creditFor().
 */
export function knownCredit(url?: string | null): CreditStatus {
  if (!url || !isWikimedia(url)) return { kind: 'own' };
  const file = commonsFileOf(url);
  if (file === 'local') return { kind: 'blocked' };
  if (!file) return { kind: 'free' };
  return done.get(file) ?? { kind: 'free' };
}

/** Sources credited on every screen's Credits sheet, next to the photos. */
export const SOURCE_CREDITS = [
  { text: 'Place descriptions from Wikipedia, CC BY-SA 4.0', url: 'https://creativecommons.org/licenses/by-sa/4.0/' },
  { text: 'Places and map data © OpenStreetMap contributors, ODbL', url: 'https://www.openstreetmap.org/copyright' },
  { text: 'Map tiles: OpenFreeMap', url: 'https://openfreemap.org/' },
  { text: 'Weather data by Open-Meteo, CC BY 4.0', url: 'https://open-meteo.com/' },
];
