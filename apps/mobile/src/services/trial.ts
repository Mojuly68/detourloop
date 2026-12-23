// How the paywall words a free trial and the yearly saving. Pure, so it can be checked without a store.

export type Trial = { count: number; unit: 'day' | 'month' | 'year' };

/** From the store's period ("DAY", "WEEK", "MONTH", "YEAR" and how many). Weeks are shown as days. */
export function toTrial(unit: string | undefined, count: number | undefined): Trial | undefined {
  if (!count || count < 1) return undefined;
  if (unit === 'DAY') return { count, unit: 'day' };
  if (unit === 'WEEK') return { count: count * 7, unit: 'day' };
  if (unit === 'MONTH') return { count, unit: 'month' };
  if (unit === 'YEAR') return { count, unit: 'year' };
  return undefined;
}

/** "7-day", as in "Start 7-day free trial". */
export const trialName = (t: Trial) => `${t.count}-${t.unit}`;

/** "7 days", as in "7 days free". */
export const trialSpan = (t: Trial) => `${t.count} ${t.unit}${t.count === 1 ? '' : 's'}`;

/** What a year saves against twelve months, in whole percent. Undefined when it saves nothing. */
export function yearlySaving(yearly: number | undefined, monthly: number | undefined): number | undefined {
  if (!yearly || !monthly) return undefined;
  const percent = Math.round((1 - yearly / (monthly * 12)) * 100);
  return percent > 0 ? percent : undefined;
}
