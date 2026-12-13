// Booking links for a trip's area. Affiliate IDs are PUBLIC partner ids (they appear in every link), set per build:
//   EXPO_PUBLIC_AFF_BOOKING_AID, EXPO_PUBLIC_AFF_GYG_PARTNER, EXPO_PUBLIC_AFF_VIATOR_PID
// With no ID configured the link still works but is a plain search link and is NOT labelled as an affiliate link.
// Rule: links are always labelled, never replace an in-app result, and never change what the app recommends.
import type { Trip } from '@/data/types';

const env = {
  booking: process.env.EXPO_PUBLIC_AFF_BOOKING_AID?.trim() || undefined,
  gyg: process.env.EXPO_PUBLIC_AFF_GYG_PARTNER?.trim() || undefined,
  viator: process.env.EXPO_PUBLIC_AFF_VIATOR_PID?.trim() || undefined,
};

export type AffiliateKind = 'stays' | 'tours';
export interface BookingLink { kind: AffiliateKind; partner: string; label: string; url: string; affiliate: boolean }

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
  out.push({ kind: 'stays', partner: 'Booking.com', label: 'Find a place to stay', url: stays, affiliate: !!env.booking });

  if (env.gyg) {
    out.push({ kind: 'tours', partner: 'GetYourGuide', label: 'Tours and activities', url: `https://www.getyourguide.com/s/?q=${q(place)}&partner_id=${q(env.gyg)}&utm_medium=online_publisher&utm_source=${q(env.gyg)}&cmp=detourloop-trip`, affiliate: true });
  } else if (env.viator) {
    out.push({ kind: 'tours', partner: 'Viator', label: 'Tours and activities', url: `https://www.viator.com/searchResults/all?text=${q(place)}&pid=${q(env.viator)}&mcid=42383&medium=link&campaign=detourloop-trip`, affiliate: true });
  } else {
    out.push({ kind: 'tours', partner: 'GetYourGuide', label: 'Tours and activities', url: `https://www.getyourguide.com/s/?q=${q(place)}`, affiliate: false });
  }
  return out;
}

/** Disclosure shown next to the links, only when at least one of them earns the app a commission. */
export const AFFILIATE_NOTE = 'Some links are affiliate links: DetourLoop may earn a commission if you book, at no extra cost to you. It never changes which places we suggest.';
