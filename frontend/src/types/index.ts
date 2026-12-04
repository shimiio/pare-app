export const BillingCycle = {
  Monthly: 0,
  Yearly: 1,
  Weekly: 2,
  EveryTwentyEightDays: 3,
} as const;

export const Status = {
  Active: 0,
  Cancelled: 1,
  Paused: 2,
} as const;

export type BillingCycleValue =
  (typeof BillingCycle)[keyof typeof BillingCycle];
export type StatusValue = (typeof Status)[keyof typeof Status];

// Record<BillingCycleValue, ...> forces a name for every cycle: adding a cycle without one fails to compile
export const BILLING_CYCLE_NAMES: Record<BillingCycleValue, string> = {
  [BillingCycle.Monthly]: "Monthly",
  [BillingCycle.Yearly]: "Yearly",
  [BillingCycle.Weekly]: "Weekly",
  [BillingCycle.EveryTwentyEightDays]: "Every 28 days",
};

export interface Subscription {
  id: number;
  name: string;
  price?: number;
  currency: string;
  billingCycle: BillingCycleValue;
  status: StatusValue;
  nextBillingDate: string;
  startDate: string;
  serviceUrl: string;
  // Free until this day, which is the first payment (null: paid from the start)
  trialEndsOn?: string | null;
  // No payment after this day (null: no end)
  endsOn?: string | null;
  // The charge lands up to this many days either side of nextBillingDate (0: exact)
  dateFlexDays?: number;
}

export interface WriteSubscription {
  name?: string;
  price?: number;
  currency?: string;
  billingCycle?: BillingCycleValue;
  status?: StatusValue;
  nextBillingDate: string;
  startDate?: string;
  serviceUrl?: string;
  trialEndsOn?: string | null;
  endsOn?: string | null;
  dateFlexDays?: number;
}

export interface User {
  name: string;
  email: string;
  currency: string;
  isEmailVerified: boolean;
  // A visitor's demo account: sample data, deleted at demoExpiresAtUtc
  isDemo: boolean;
  demoExpiresAtUtc: string | null;
  // IANA id ("Europe/Vienna"); null until the app has sent the browser's zone
  timeZone: string | null;
  // The reminder email: so many days before a payment, at this hour of the user's day
  reminderDaysBefore: number;
  reminderHour: number;
}
