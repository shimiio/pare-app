import {
  BillingCycle,
  type BillingCycleValue,
  type Subscription,
} from "../types";

// price input validation
export const sanitizePriceInput = (value: string): string | null => {
  const input = value.replace(",", ".");
  if (input.length > 6) return null;
  if (/^\d*\.?\d{0,2}$/.test(input) || input === "") return input;
  return null;
};

// calculate the next billing date between start date and cycle
export const calculateNextBilling = (
  startDateStr: string,
  cycle: BillingCycleValue,
  referenceDate: Date = new Date(),
): string => {
  if (!startDateStr) return "";

  const [year, month, day] = startDateStr.split("-").map(Number);
  const nextBilling = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));

  const todayUTC = new Date(
    Date.UTC(
      referenceDate.getUTCFullYear(),
      referenceDate.getUTCMonth(),
      referenceDate.getUTCDate(),
      12,
      0,
      0,
    ),
  );

  while (nextBilling <= todayUTC) {
    if (cycle === BillingCycle.Monthly) {
      nextBilling.setUTCMonth(nextBilling.getUTCMonth() + 1);
    } else if (cycle === BillingCycle.Yearly) {
      nextBilling.setUTCFullYear(nextBilling.getUTCFullYear() + 1);
    } else if (cycle === BillingCycle.Weekly) {
      nextBilling.setUTCDate(nextBilling.getUTCDate() + 7);
    } else if (cycle === BillingCycle.EveryTwentyEightDays) {
      nextBilling.setUTCDate(nextBilling.getUTCDate() + 28);
    } else {
      break;
    }
  }

  const yyyy = nextBilling.getUTCFullYear();
  const mm = String(nextBilling.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(nextBilling.getUTCDate()).padStart(2, "0");

  return `${yyyy}-${mm}-${dd}`;
};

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
  sub: Pick<Subscription, "nextBillingDate" | "billingCycle">,
  now: Date = new Date(),
): BillingCycleSpan => {
  const [y, m, d] = sub.nextBillingDate.slice(0, 10).split("-").map(Number);
  const end = Date.UTC(y, m - 1, d);

  let start: number;
  switch (sub.billingCycle) {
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
