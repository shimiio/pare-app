import { BillingCycle, type BillingCycleValue, type Subscription } from "../types";

const DAY_MS = 24 * 60 * 60 * 1000;

// Today's calendar date as UTC midnight, the same form as the dates from the API
export const utcDay = (now: Date = new Date()) =>
  Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());

const parseDay = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return { y, m: m - 1, d };
};

// A yyyy-mm-dd date as UTC midnight, the form every date here is compared in
export const dayOf = (iso: string) => {
  const { y, m, d } = parseDay(iso);
  return Date.UTC(y, m, d);
};

const daysInMonth = (year: number, monthIndex: number) =>
  new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();

// The k-th payment counted from an anchor date (k = 0 is the anchor itself). Months and years
// are counted from the anchor, not from the previous payment, so a subscription on the 31st
// pays on 28 February and is back on the 31st in March instead of drifting to the 28th.
export const nthPayment = (anchorIso: string, cycle: BillingCycleValue, k: number): number => {
  const { y, m, d } = parseDay(anchorIso);
  switch (cycle) {
    case BillingCycle.Weekly:
      return Date.UTC(y, m, d) + k * 7 * DAY_MS;
    case BillingCycle.EveryTwentyEightDays:
      return Date.UTC(y, m, d) + k * 28 * DAY_MS;
    case BillingCycle.Yearly:
      return Date.UTC(y + k, m, Math.min(d, daysInMonth(y + k, m)));
    default: {
      const month = m + k;
      return Date.UTC(y, month, Math.min(d, daysInMonth(y, month)));
    }
  }
};

// The day payments are counted from: the end of a free trial (its first payment), or the start
export const firstPaymentDate = (sub: Pick<Subscription, "startDate" | "trialEndsOn">) =>
  sub.trialEndsOn ?? sub.startDate;

// The last day a subscription can charge, as UTC midnight; no end is Infinity
const lastDay = (sub: Pick<Subscription, "endsOn">) =>
  sub.endsOn ? dayOf(sub.endsOn) : Infinity;

export interface UpcomingPayment {
  day: number; // UTC midnight
  sub: Subscription;
}

// Every payment of the given subscriptions from today for the next `days` days, in date order.
// A monthly subscription can show up twice in 30 days, a weekly one four or five times.
export const getUpcomingPayments = (
  subs: Subscription[],
  days: number,
  now: Date = new Date(),
): UpcomingPayment[] => {
  const from = utcDay(now);
  const until = from + days * DAY_MS;
  const payments: UpcomingPayment[] = [];

  for (const sub of subs) {
    for (let k = 0; k < 400; k++) {
      const day = nthPayment(sub.nextBillingDate, sub.billingCycle, k);
      if (day >= until || day > lastDay(sub)) break;
      if (day >= from) payments.push({ day, sub });
    }
  }
  return payments.sort((a, b) => a.day - b.day);
};

// How many payments a subscription has made up to and including today: from the end of its
// free trial (or its start), and none after its end date. It assumes it ran without a break,
// so it is an estimate for a paused-and-resumed one.
export const countPaymentsSince = (
  sub: Pick<Subscription, "startDate" | "billingCycle" | "trialEndsOn" | "endsOn">,
  now: Date = new Date(),
): number => {
  const anchor = firstPaymentDate(sub);
  if (!anchor) return 0;
  const until = Math.min(utcDay(now), lastDay(sub));
  let count = 0;
  // A weekly subscription makes about 520 payments in ten years; this is a safety limit
  while (count < 5000 && nthPayment(anchor, sub.billingCycle, count) <= until) count++;
  return count;
};

// Still in its free trial: nothing paid yet
export const isInTrial = (sub: Pick<Subscription, "trialEndsOn">, now: Date = new Date()) =>
  !!sub.trialEndsOn && utcDay(now) < dayOf(sub.trialEndsOn);

// Split `total` whole cells between values in proportion to them (largest remainder), so the
// cells always add up to exactly `total`. Zero values get no cells.
export const allocateCells = (values: number[], total: number): number[] => {
  const sum = values.reduce((a, b) => a + b, 0);
  if (sum <= 0) return values.map(() => 0);

  const exact = values.map((v) => (v / sum) * total);
  const cells = exact.map(Math.floor);
  let left = total - cells.reduce((a, b) => a + b, 0);

  const byRemainder = exact
    .map((v, i) => ({ i, rest: v - Math.floor(v) }))
    .sort((a, b) => b.rest - a.rest);
  for (const { i } of byRemainder) {
    if (left === 0) break;
    if (values[i] > 0) {
      cells[i]++;
      left--;
    }
  }
  return cells;
};
