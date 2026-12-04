import {
  BillingCycle,
  type BillingCycleValue,
  type Subscription,
} from "../types";
import { dayOf, nthPayment, utcDay } from "./analyticsUtils";

// price input validation
export const sanitizePriceInput = (value: string): string | null => {
  const input = value.replace(",", ".");
  if (input.length > 6) return null;
  if (/^\d*\.?\d{0,2}$/.test(input) || input === "") return input;
  return null;
};

// The first payment on or after today, counted from the start date. Counting every payment
// from the start (not from the previous one) keeps the day: 31 Jan, 28 Feb, 31 Mar. Stepping
// from the previous date would turn 31 Jan + 1 month into 3 March.
// A payment due today is still the next one: the renewal job moves it on only once the day
// is over, so saving the form on a payment day must not skip it to the next cycle.
// flexDays: an approximate date stays that many days after it too (its window is still open).
export const calculateNextBilling = (
  startDateStr: string,
  cycle: BillingCycleValue,
  referenceDate: Date = new Date(),
  flexDays = 0,
): string => {
  if (!startDateStr) return "";

  const today = utcDay(referenceDate) - flexDays * 24 * 60 * 60 * 1000;
  let k = 0;
  // 10000 weekly payments are about 190 years: a safety limit, not a real case
  while (k < 10000 && nthPayment(startDateStr, cycle, k) < today) k++;
  return new Date(nthPayment(startDateStr, cycle, k)).toISOString().slice(0, 10);
};

const isoDay = (day: number) => new Date(day).toISOString().slice(0, 10);

// The date of the n-th payment (n = 1 is the first) counted from an anchor, as yyyy-mm-dd:
// the end date of a subscription that stops after n payments
export const nthPaymentIso = (anchorIso: string, cycle: BillingCycleValue, n: number): string =>
  isoDay(nthPayment(anchorIso, cycle, Math.max(0, n - 1)));

// The last payment on or before an end date: where a finished subscription's date stays
export const lastPaymentOnOrBefore = (
  anchorIso: string,
  cycle: BillingCycleValue,
  endIso: string,
): string => {
  const end = dayOf(endIso);
  let k = 0;
  while (k < 10000 && nthPayment(anchorIso, cycle, k + 1) <= end) k++;
  return isoDay(nthPayment(anchorIso, cycle, k));
};

// Today's date in the user's time zone as yyyy-mm-dd, the value a date input expects.
// toISOString() would give the UTC date, which is yesterday just after midnight in Europe.
export const todayIso = (now: Date = new Date()): string =>
  new Date(utcDay(now)).toISOString().slice(0, 10);

// format the next billing
export const formatNextBilling = (isoDate: string): string => {
  const [year, month, day] = isoDate.split("-");
  return `${day}/${month}/${year}`;
};

// get monthly amount from subscription
export const getMonthlyAmount = (
  sub: Subscription,
  toDefaultCurrency: (amount: number, fromCurrency: string) => number,
): number => {
  const price = sub.price ?? 0;
  const inDefault = toDefaultCurrency(price, sub.currency);

  switch (sub.billingCycle) {
    case BillingCycle.Monthly:
      return inDefault;
    case BillingCycle.Yearly:
      return inDefault / 12;
    case BillingCycle.Weekly:
      return inDefault * 4.33;
    case BillingCycle.EveryTwentyEightDays:
      // average days in a month (365.25 / 12) divided by the 28-day cycle
      return inDefault * (365.25 / 12 / 28);
    default:
      return inDefault;
  }
};

// get monthly expenses subscription
export const getMonthlyExpenses = (
  subs: Subscription[],
  toDefaultCurrency: (amount: number, fromCurrency: string) => number,
) => {
  return subs.reduce(
    (sum, sub) => sum + getMonthlyAmount(sub, toDefaultCurrency),
    0,
  );
};

// get yearly expenses subscription
export const getYearlyExpenses = (
  subscription: Subscription[],
  toDefaultCurrency: (amount: number, fromCurrency: string) => number,
) => {
  const monthly = getMonthlyExpenses(subscription, toDefaultCurrency);
  return monthly * 12;
};

const DAY_MS = 24 * 60 * 60 * 1000;

const daysInMonth = (year: number, monthIndex: number) =>
  new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();

export interface BillingCycleSpan {
  start: Date; // the payment before the next one
  end: Date; // the next payment
  progress: number; // 0 right after a payment, 1 on the day of the next
}

// Where today falls between the previous payment and the next one. The previous payment is
// the next billing date stepped one cycle back; a month back from 31 March is 28/29 February,
// not 3 March. Dates are compared as calendar days, so the time of day does not matter.
export const getBillingCycleSpan = (
  sub: Pick<Subscription, "nextBillingDate" | "billingCycle"> &
    Partial<Pick<Subscription, "startDate" | "trialEndsOn">>,
  now: Date = new Date(),
): BillingCycleSpan => {
  const [y, m, d] = sub.nextBillingDate.slice(0, 10).split("-").map(Number);
  const end = Date.UTC(y, m - 1, d);

  let start: number;
  // During a free trial the bar runs from the start of the trial to its first payment
  const inTrial = !!sub.startDate && sub.trialEndsOn?.slice(0, 10) === sub.nextBillingDate.slice(0, 10);
  if (inTrial) {
    start = dayOf(sub.startDate!);
  } else switch (sub.billingCycle) {
    case BillingCycle.Yearly:
      start = Date.UTC(y - 1, m - 1, Math.min(d, daysInMonth(y - 1, m - 1)));
      break;
    case BillingCycle.Weekly:
      start = end - 7 * DAY_MS;
      break;
    case BillingCycle.EveryTwentyEightDays:
      start = end - 28 * DAY_MS;
      break;
    default:
      start = Date.UTC(y, m - 2, Math.min(d, daysInMonth(y, m - 2)));
  }

  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const progress = Math.min(1, Math.max(0, (today - start) / (end - start)));

  return { start: new Date(start), end: new Date(end), progress };
};
