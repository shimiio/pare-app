import { describe, it, expect, vi } from "vitest";
import { BillingCycle, Status, type Subscription } from "../types";
import {
  sanitizePriceInput,
  calculateNextBilling,
  getMonthlyAmount,
  getYearlyExpenses,
  getMonthlyExpenses,
  getBillingCycleSpan,
  lastPaymentOnOrBefore,
  nthPaymentIso,
  todayIso,
} from "./subscriptionUtils";

const createSubscription = (partial: Partial<Subscription>): Subscription => ({
  id: 1,
  name: "Test Service",
  currency: "EUR",
  billingCycle: BillingCycle.Monthly,
  status: Status.Active,
  nextBillingDate: "2026-06-02",
  startDate: "2026-06-02",
  serviceUrl: "https://example.com",
  ...partial,
});

describe("sanitizePriceInput", () => {
  it("should return valid price with dot", () => {
    expect(sanitizePriceInput("9.99")).toBe("9.99");
  });

  it("should replace comma with dot", () => {
    expect(sanitizePriceInput("9,99")).toBe("9.99");
  });

  it("should return null for non-numeric input", () => {
    expect(sanitizePriceInput("abc")).toBe(null);
  });

  it("should return null for length greater than 6 characters", () => {
    expect(sanitizePriceInput("1234567")).toBe(null);
  });

  it("should return valid input for exactly 6 characters", () => {
    expect(sanitizePriceInput("123456")).toBe("123456");
  });

  it("should return null for more than 2 decimal places", () => {
    expect(sanitizePriceInput("123.123")).toBe(null);
  });
});

describe("calculateNextBilling", () => {
  const referenceDate = new Date(Date.UTC(2026, 5, 15, 12, 0, 0));

  it("should calculate next billing date for monthly cycle", () => {
    expect(calculateNextBilling("2026-06-02", BillingCycle.Monthly, referenceDate)).toBe(
      "2026-07-02",
    );
  });

  it("should calculate next billing date for yearly cycle", () => {
    expect(calculateNextBilling("2026-06-02", BillingCycle.Yearly, referenceDate)).toBe(
      "2027-06-02",
    );
  });

  it("should calculate next billing date for 28-day cycle", () => {
    expect(
      calculateNextBilling("2026-06-02", BillingCycle.EveryTwentyEightDays, referenceDate),
    ).toBe("2026-06-30");
  });

  it("should keep the 31st after a short month instead of moving to the 3rd", () => {
    const midFeb = new Date(Date.UTC(2027, 1, 15, 12, 0, 0));
    const midMar = new Date(Date.UTC(2027, 2, 15, 12, 0, 0));
    expect(calculateNextBilling("2027-01-31", BillingCycle.Monthly, midFeb)).toBe("2027-02-28");
    expect(calculateNextBilling("2027-01-31", BillingCycle.Monthly, midMar)).toBe("2027-03-31");
  });

  it("should keep a start date of today as the next payment", () => {
    expect(calculateNextBilling("2026-06-15", BillingCycle.Weekly, referenceDate)).toBe("2026-06-15");
  });

  it("should keep today's payment on a payment day instead of skipping to the next cycle", () => {
    // started 2 July, today is 2 December: the payment due today is still the next one
    const paymentDay = new Date(2026, 11, 2, 12, 0, 0);
    expect(calculateNextBilling("2026-07-02", BillingCycle.Monthly, paymentDay)).toBe("2026-12-02");
    const dayAfter = new Date(2026, 11, 3, 12, 0, 0);
    expect(calculateNextBilling("2026-07-02", BillingCycle.Monthly, dayAfter)).toBe("2027-01-02");
  });

  it("should roll a 28-day cycle forward past several periods", () => {
    expect(
      calculateNextBilling("2026-01-01", BillingCycle.EveryTwentyEightDays, referenceDate),
    ).toBe("2026-06-18"); // 2026-01-01 + 6 * 28 days
  });
});

describe("Subscription Expenses Calculations", () => {
  const mockToDefaultCurrency = vi.fn(
    (amount: number, fromCurrency: string) => {
      if (fromCurrency === "USD") return amount * 2;
      return amount;
    },
  );

  describe("getMonthlyAmount", () => {
    it("should return monthly amount for monthly subscription (cycle 0)", () => {
      const sub = createSubscription({
        price: 100,
        currency: "EUR",
        billingCycle: BillingCycle.Monthly,
      });
      expect(getMonthlyAmount(sub, mockToDefaultCurrency)).toBe(100);
    });

    it("should correctly divide the amount for the annual subscription (cycle 1)", () => {
      const sub = createSubscription({
        price: 120,
        currency: "EUR",
        billingCycle: BillingCycle.Yearly,
      });
      expect(getMonthlyAmount(sub, mockToDefaultCurrency)).toBe(10); // 120 / 12
    });

    it("should correctly multiply the amount for a weekly subscription (cycle 2)", () => {
      const sub = createSubscription({
        price: 10,
        currency: "EUR",
        billingCycle: BillingCycle.Weekly,
      });
      expect(getMonthlyAmount(sub, mockToDefaultCurrency)).toBe(43.3); // 10 * 4.33
    });

    it("should convert a 28-day subscription to a monthly amount (cycle 3)", () => {
      const sub = createSubscription({
        price: 28,
        currency: "EUR",
        billingCycle: BillingCycle.EveryTwentyEightDays,
      });
      expect(getMonthlyAmount(sub, mockToDefaultCurrency)).toBeCloseTo(30.4375); // 28 * 365.25 / 12 / 28
    });

    it("should return 0 if price is not specified (undefined)", () => {
      const sub = createSubscription({
        currency: "EUR",
        billingCycle: BillingCycle.Monthly,
        price: undefined,
      });
      expect(getMonthlyAmount(sub, mockToDefaultCurrency)).toBe(0);
    });

    it("should apply currency conversion", () => {
      const sub = createSubscription({
        price: 100,
        currency: "USD",
        billingCycle: BillingCycle.Monthly,
      });
      expect(getMonthlyAmount(sub, mockToDefaultCurrency)).toBe(200);
    });
  });

  describe("getMonthlyExpenses", () => {
    it("should add up the monthly subscription mass costs", () => {
      const subs: Subscription[] = [
        createSubscription({ price: 100, currency: "EUR", billingCycle: BillingCycle.Monthly }), // 100 per month
        createSubscription({ price: 120, currency: "EUR", billingCycle: BillingCycle.Yearly }), // 10 per month
      ];

      expect(getMonthlyExpenses(subs, mockToDefaultCurrency)).toBe(110);
    });

    it("should return 0 for empty array", () => {
      expect(getMonthlyExpenses([], mockToDefaultCurrency)).toBe(0);
    });
  });

  describe("getYearlyExpenses", () => {
    it("should multiply monthly expenses by 12", () => {
      const subs: Subscription[] = [
        createSubscription({ price: 100, currency: "EUR", billingCycle: BillingCycle.Monthly }), // 100 per month
        createSubscription({ price: 10, currency: "EUR", billingCycle: BillingCycle.Monthly }), // 10 per month
      ];

      expect(getYearlyExpenses(subs, mockToDefaultCurrency)).toBe(1320);
    });
  });
});

describe("getBillingCycleSpan", () => {
  const at = (iso: string) => new Date(`${iso}T15:00:00`);

  it("should be halfway through a 30-day month on day 15", () => {
    const sub = { nextBillingDate: "2026-12-01", billingCycle: BillingCycle.Monthly };
    const span = getBillingCycleSpan(sub, at("2026-11-16"));
    expect(span.start.toISOString().slice(0, 10)).toBe("2026-11-01");
    expect(span.progress).toBe(0.5);
  });

  it("should step a month back to the last day of a shorter month", () => {
    const sub = { nextBillingDate: "2026-03-31", billingCycle: BillingCycle.Monthly };
    expect(getBillingCycleSpan(sub, at("2026-03-01")).start.toISOString().slice(0, 10)).toBe(
      "2026-02-28",
    );
  });

  it("should step a month back across the new year", () => {
    const sub = { nextBillingDate: "2027-01-10", billingCycle: BillingCycle.Monthly };
    expect(getBillingCycleSpan(sub, at("2027-01-01")).start.toISOString().slice(0, 10)).toBe(
      "2026-12-10",
    );
  });

  it("should use a year, 7 days and 28 days for the other cycles", () => {
    const next = "2026-12-29";
    const start = (billingCycle: Subscription["billingCycle"]) =>
      getBillingCycleSpan({ nextBillingDate: next, billingCycle }, at("2026-12-28"))
        .start.toISOString()
        .slice(0, 10);
    expect(start(BillingCycle.Yearly)).toBe("2025-12-29");
    expect(start(BillingCycle.Weekly)).toBe("2026-12-22");
    expect(start(BillingCycle.EveryTwentyEightDays)).toBe("2026-12-01");
  });

  it("should be fully peeled on the payment day and stay within 0..1", () => {
    const sub = { nextBillingDate: "2026-12-08", billingCycle: BillingCycle.Weekly };
    expect(getBillingCycleSpan(sub, at("2026-12-08")).progress).toBe(1);
    expect(getBillingCycleSpan(sub, at("2026-12-20")).progress).toBe(1);
    expect(getBillingCycleSpan(sub, at("2026-11-20")).progress).toBe(0);
  });
});

describe("todayIso", () => {
  it("should give the local date, not the UTC one", () => {
    // 00:30 local time on 2 Dec; in any zone east of UTC the UTC date is still 1 Dec
    expect(todayIso(new Date(2026, 11, 2, 0, 30))).toBe("2026-12-02");
  });
});

describe("end dates and trials", () => {
  it("finds the date of the n-th payment", () => {
    expect(nthPaymentIso("2026-01-31", BillingCycle.Monthly, 1)).toBe("2026-01-31"); // a one-off
    expect(nthPaymentIso("2026-01-31", BillingCycle.Monthly, 2)).toBe("2026-02-28");
    expect(nthPaymentIso("2026-12-01", BillingCycle.Weekly, 3)).toBe("2026-12-15");
  });

  it("finds the last payment on or before an end date", () => {
    expect(lastPaymentOnOrBefore("2026-10-05", BillingCycle.Monthly, "2026-12-20")).toBe("2026-12-05");
    expect(lastPaymentOnOrBefore("2026-10-05", BillingCycle.Monthly, "2026-12-05")).toBe("2026-12-05");
  });

  it("runs the peel bar from the start of a trial to its first payment", () => {
    const span = getBillingCycleSpan(
      { nextBillingDate: "2026-12-17", billingCycle: BillingCycle.Monthly, startDate: "2026-12-03", trialEndsOn: "2026-12-17" },
      new Date(2026, 11, 10),
    );
    expect(span.start.toISOString().slice(0, 10)).toBe("2026-12-03");
    expect(span.progress).toBeCloseTo(0.5);
  });
});
