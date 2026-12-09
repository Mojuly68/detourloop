// Asking for an App Store / Google Play rating.
//
// iPhone uses Apple's SKStoreReviewController and Android uses Google Play In-App Review, both through
// expo-store-review. The system decides whether a prompt is actually shown (Apple allows at most 3 a year,
// Google has its own quota) and never tells us the answer, so we only ask:
//   • after a positive moment (the person just added a stop to a trip),
//   • once the app has been opened on at least 3 different days and installed for at least 5 days,
//   • after at least 3 stops have been added in total,
//   • and no more than once every 90 days.
// Never on first launch, never after an error, never from a button labelled "Rate": that button opens the store page.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Linking, Platform } from 'react-native';

/** The native module is loaded only when needed, inside try/catch: if it is missing or broken in a build, the app still starts. */
function storeReview(): typeof import('expo-store-review') | null {
  try { return require('expo-store-review'); } catch { return null; }
}

const KEY = 'detour.reviewPrompt.v1';
const DAY = 86400000;
const APPLE_ID = '6839385712';
const ANDROID_PACKAGE = 'com.detourloop.app';

interface State { firstSeen: number; days: string[]; stops: number; lastAsked?: number }

async function load(): Promise<State> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as State;
  } catch {}
  return { firstSeen: Date.now(), days: [], stops: 0 };
}
const save = (s: State) => AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => {});

/** Call once per app start: counts the days the app has been opened. */
export async function noteAppOpened() {
  if (Platform.OS === 'web') return;
  const s = await load();
  const today = new Date().toISOString().slice(0, 10);
  if (!s.days.includes(today)) { s.days = [...s.days.slice(-9), today]; await save(s); }
}

/** Call after a positive moment (a stop was added). Asks for a rating only when every condition holds. */
export async function noteStopAdded() {
  if (Platform.OS === 'web') return;
  const s = await load();
  s.stops += 1;
  const ready =
    s.stops >= 3 &&
    s.days.length >= 3 &&
    Date.now() - s.firstSeen >= 5 * DAY &&
    (!s.lastAsked || Date.now() - s.lastAsked >= 90 * DAY);
  if (ready) {
    try {
      const StoreReview = storeReview();
      if (StoreReview && await StoreReview.hasAction() && await StoreReview.isAvailableAsync()) {
        // Small delay so the prompt does not cover the stop the person just added.
        setTimeout(() => { StoreReview.requestReview().catch(() => {}); }, 1500);
        s.lastAsked = Date.now();
      }
    } catch {}
  }
  await save(s);
}

/** For a "Rate DetourLoop" row: opens the store's review page directly (always shows, unlike requestReview). */
export function openStoreReviewPage() {
  const url = Platform.OS === 'ios'
    ? `https://apps.apple.com/app/id${APPLE_ID}?action=write-review`
    : `https://play.google.com/store/apps/details?id=${ANDROID_PACKAGE}`;
  return Linking.openURL(url);
}
