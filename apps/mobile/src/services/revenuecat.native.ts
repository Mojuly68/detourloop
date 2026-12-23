// RevenueCat on iOS and Android. Metro loads this file on native only; revenuecat.ts is the web stand-in.
//
// RevenueCat dashboard setup this code expects:
//   Entitlement  "plus"
//   Offering     the current offering, with a Monthly package ($rc_monthly) and an Annual package ($rc_annual)
//   Products     detourloop_monthly ($2.99) / detourloop_annual ($19.99, 7-day free trial) in both stores
import { Platform } from 'react-native';
import Purchases, { LOG_LEVEL, type CustomerInfo, type PurchasesPackage, type PurchasesStoreProduct } from 'react-native-purchases';
import { config } from './config';
import { toTrial, type Trial } from './trial';

export type Plan = 'free' | 'plus' | 'annual';
/** `price` is what renews, in the local currency; `trial` is set only when this account would really get one. */
export type StorePackage = { plan: 'plus' | 'annual'; priceString: string; price: number; trial?: Trial; pkg: PurchasesPackage };

export const ENTITLEMENT = 'plus';
const apiKey = Platform.OS === 'ios' ? config.revenueCatIosKey : config.revenueCatAndroidKey;

/** True when this build has a RevenueCat key for this platform. */
export const rcAvailable = Boolean(apiKey);

let configured = false;
let userId: string | undefined;

export function planFromInfo(ci: CustomerInfo): Plan {
  const e = ci.entitlements.active[ENTITLEMENT];
  if (!e) return 'free';
  return /annual|year/i.test(e.productIdentifier) ? 'annual' : 'plus';
}

/**
 * Configure once. With an account (cloud mode) the Supabase user id is the RevenueCat app user id,
 * so the webhook can update the right profile. In demo mode RevenueCat uses an anonymous id.
 */
export async function rcInit(appUserId?: string, onChange?: (p: Plan) => void) {
  if (!apiKey) return;
  if (!configured) {
    if (__DEV__) Purchases.setLogLevel(LOG_LEVEL.WARN);
    Purchases.configure({ apiKey, appUserID: appUserId ?? null });
    configured = true;
    userId = appUserId;
    if (onChange) Purchases.addCustomerInfoUpdateListener((ci) => onChange(planFromInfo(ci)));
  } else if (appUserId && appUserId !== userId) {
    await Purchases.logIn(appUserId);
    userId = appUserId;
  }
}

export async function rcPlan(): Promise<Plan | null> {
  if (!configured) return null;
  try { return planFromInfo(await Purchases.getCustomerInfo()); } catch { return null; }
}

/** The free trial this account would get, or undefined. Never promise one the store won't give. */
async function freeTrial(p: PurchasesStoreProduct): Promise<Trial | undefined> {
  if (Platform.OS === 'android') {
    // Google only returns offers this account can still use.
    const period = p.defaultOption?.freePhase?.billingPeriod;
    return toTrial(period?.unit, period?.value);
  }
  const intro = p.introPrice;
  if (!intro || intro.price !== 0) return undefined;
  try {
    // Apple returns the offer to everyone, so ask whether this account has already used it.
    const r = await Purchases.checkTrialOrIntroductoryPriceEligibility([p.identifier]);
    if (r[p.identifier]?.status !== Purchases.INTRO_ELIGIBILITY_STATUS.INTRO_ELIGIBILITY_STATUS_ELIGIBLE) return undefined;
  } catch {
    return undefined;
  }
  return toTrial(intro.periodUnit, intro.periodNumberOfUnits * intro.cycles);
}

/** Packages from the current offering, with the store's localised prices. */
export async function rcPackages(): Promise<StorePackage[]> {
  if (!configured) return [];
  const o = await Purchases.getOfferings();
  const cur = o.current;
  if (!cur) return [];
  const out: StorePackage[] = [];
  for (const [plan, pkg] of [['annual', cur.annual], ['plus', cur.monthly]] as const) {
    if (!pkg) continue;
    const full = pkg.product.defaultOption?.fullPricePhase?.price.amountMicros; // Google Play only
    out.push({ plan, priceString: pkg.product.priceString, price: full ? full / 1e6 : pkg.product.price, trial: await freeTrial(pkg.product), pkg });
  }
  return out;
}

export async function rcPurchase(p: StorePackage): Promise<{ plan: Plan; cancelled?: boolean; error?: string }> {
  try {
    const r = await Purchases.purchasePackage(p.pkg);
    return { plan: planFromInfo(r.customerInfo) };
  } catch (e: any) {
    if (e?.userCancelled) return { plan: 'free', cancelled: true };
    return { plan: 'free', error: e?.message ?? 'The purchase did not go through.' };
  }
}

export async function rcRestore(): Promise<{ plan: Plan; error?: string }> {
  try { return { plan: planFromInfo(await Purchases.restorePurchases()) }; }
  catch (e: any) { return { plan: 'free', error: e?.message ?? 'Could not restore purchases.' }; }
}
