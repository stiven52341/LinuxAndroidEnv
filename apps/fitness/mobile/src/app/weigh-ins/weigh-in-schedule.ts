import { addDays, addMonthsToDay } from '../shared/dates';

/** How often the user wants to be weighed. */
export type WeighInFrequency = 'weekly' | 'biweekly' | 'monthly' | 'never';

const DAYS: Record<'weekly' | 'biweekly', number> = { weekly: 7, biweekly: 14 };

/**
 * Next days to be weighed after the last time. They are always counted from it, so a monthly
 * weigh-in on the 31st uses the last day of shorter months and then returns to the 31st.
 */
export function nextWeighIns(last: string, frequency: WeighInFrequency, count: number): string[] {
  if (frequency === 'never') {
    return [];
  }
  return Array.from({ length: count }, (_, index) =>
    frequency === 'monthly'
      ? addMonthsToDay(last, index + 1)
      : addDays(last, DAYS[frequency] * (index + 1)),
  );
}

/** Tells whether it is time to be weighed again. */
export function isWeighInDue(last: string, frequency: WeighInFrequency, today: string): boolean {
  const [next] = nextWeighIns(last, frequency, 1);
  return next !== undefined && next <= today;
}
