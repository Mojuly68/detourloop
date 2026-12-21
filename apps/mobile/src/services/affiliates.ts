// Booking links for a trip's area. Affiliate IDs are PUBLIC partner ids (they appear in every link), set per build:
//   EXPO_PUBLIC_AFF_BOOKING_AID, EXPO_PUBLIC_AFF_GYG_PARTNER, EXPO_PUBLIC_AFF_VIATOR_PID
// With no ID configured the link still works but is a plain search link and is NOT labelled as an affiliate link.
// Rule: links are always labelled, never replace an in-app result, and never change what the app recommends.
import type { Stop, Trip } from '@/data/types';
import { supabase } from './supabase';

const env = {
  booking: process.env.EXPO_PUBLIC_AFF_BOOKING_AID?.trim() || undefined,
  gyg: process.env.EXPO_PUBLIC_AFF_GYG_PARTNER?.trim() || undefined,
  viator: process.env.EXPO_PUBLIC_AFF_VIATOR_PID?.trim() || undefined,
  // Car rental: paste the tracking URL from the partner programme you join, with {place} where the search text goes,
  // e.g. https://partner.example/cars?q={place}&aff=YOURID. Without it no car link is shown (a plain link earns nothing).
  carsTemplate: process.env.EXPO_PUBLIC_AFF_CARS_URL?.trim() || undefined,
  // Travel eSIM (Simbye via Awin): paste the full Awin tracking link; it is used as is. No link, no button.
  esimUrl: process.env.EXPO_PUBLIC_AFF_ESIM_URL?.trim() || undefined,
  carsPartner: process.env.EXPO_PUBLIC_AFF_CARS_NAME?.trim() || 'Car rental partner',
};

// Code issued by Simbye on Awin (confirmed live 20 Dec 2026). eSIMs only, so the wording says so. No prices, no "free".
const ESIM_CODE_NOTE = 'Use code STUDIOVEKTOR15 for 15% off eSIMs at checkout';

export type AffiliateKind = 'stays' | 'tours' | 'cars' | 'esim';
export interface BookingLink { kind: AffiliateKind; partner: string; label: string; url: string; affiliate: boolean; note?: string }

const q = encodeURIComponent;

/** Where to search: the destination if the trip has one, otherwise where it starts. */
export function bookingPlace(trip: Trip): string {
  return (trip.destination?.name ?? trip.origin.name ?? '').trim();
}

export function bookingLinks(trip: Trip): BookingLink[] {
  const place = bookingPlace(trip);
  if (!place) return [];
  const out: BookingLink[] = [];

  let stays = `https://www.booking.com/searchresults.html?ss=${q(place)}`;
  if (trip.startDate && trip.endDate && trip.endDate > trip.startDate) stays += `&checkin=${trip.startDate}&checkout=${trip.endDate}`;
  if (env.booking) stays += `&aid=${q(env.booking)}&label=detourloop-trip`;
  // Only links that earn are shown: a partner appears once its id is set (after approval).
  if (env.booking) out.push({ kind: 'stays', partner: 'Booking.com', label: 'Find a place to stay', url: stays, affiliate: true });

  if (env.gyg) {
    out.push({ kind: 'tours', partner: 'GetYourGuide', label: 'Tours and activities', url: `https://www.getyourguide.com/s/?q=${q(place)}&partner_id=${q(env.gyg)}&utm_medium=online_publisher&utm_source=${q(env.gyg)}&cmp=detourloop-trip`, affiliate: true });
  } else if (env.viator) {
    out.push({ kind: 'tours', partner: 'Viator', label: 'Tours and activities', url: `https://www.viator.com/searchResults/all?text=${q(place)}&pid=${q(env.viator)}&mcid=42383&medium=link&campaign=detourloop-trip`, affiliate: true });
  }
  if (env.carsTemplate && env.carsTemplate.includes('{place}')) {
    out.push({ kind: 'cars', partner: env.carsPartner, label: 'Rent a car', url: env.carsTemplate.replace('{place}', q(place)), affiliate: true });
  }
  const esim = esimLink();
  if (esim) out.push(esim);
  return out;
}

/** The Simbye eSIM link. Not tied to a trip, so the home screen can show it too. Null until EXPO_PUBLIC_AFF_ESIM_URL is set. */
export function esimLink(): BookingLink | null {
  // Simbye rules: no prices or "free" claims, no phone-number copy, labelled as an affiliate link.
  if (!env.esimUrl || !/^https:\/\//.test(env.esimUrl)) return null;
  return { kind: 'esim', partner: 'Simbye', label: 'Get a travel eSIM', url: env.esimUrl, affiliate: true, note: ESIM_CODE_NOTE };
}

/** Tours and activities near one stop. Same labelling rules as the trip card; null when the stop has no name. */
export function stopLinks(stop: Pick<Stop, 'name'>, area?: string): BookingLink[] {
  const name = stop.name?.trim();
  if (!name) return [];
  const text = area ? `${name} ${area}` : name;
  if (env.gyg) return [{ kind: 'tours', partner: 'GetYourGuide', label: 'Tours near here', url: `https://www.getyourguide.com/s/?q=${q(text)}&partner_id=${q(env.gyg)}&utm_medium=online_publisher&utm_source=${q(env.gyg)}&cmp=detourloop-stop`, affiliate: true }];
  if (env.viator) return [{ kind: 'tours', partner: 'Viator', label: 'Tours near here', url: `https://www.viator.com/searchResults/all?text=${q(text)}&pid=${q(env.viator)}&mcid=42383&medium=link&campaign=detourloop-stop`, affiliate: true }];
  return [];
}

/**
 * Count a tap on an affiliate-labelled link, so we can see which placements earn. Anonymous on purpose: only the partner,
 * the kind and the screen are sent (no user id, no place name, no trip). Plain links are never counted. Fire and forget:
 * a failure here must never get in the way of opening the link.
 */
export function trackAffiliateClick(link: Pick<BookingLink, 'partner' | 'kind' | 'affiliate'>, surface: 'trip' | 'stop' | 'home') {
  if (!link.affiliate || !supabase) return;
  supabase.from('affiliate_clicks').insert({ partner: link.partner, kind: link.kind, surface }).then(() => undefined, () => undefined);
}

/** Disclosure shown next to the links, only when at least one of them earns the app a commission. */
export const AFFILIATE_NOTE = 'Some links are affiliate links: DetourLoop may earn a commission if you book, at no extra cost to you. It never changes which places we suggest.';
